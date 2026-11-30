package br.app.ergane.api.identidade.service;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.app.ergane.api.identidade.model.AcessoNegocio;
import br.app.ergane.api.identidade.model.Conta;
import br.app.ergane.api.identidade.model.PapelConta;
import br.app.ergane.api.identidade.repository.AcessoNegocioRepository;
import br.app.ergane.api.identidade.repository.ContaRepository;
import br.app.ergane.api.compartilhado.exception.ContextoContaNaoSelecionadaException;
import br.app.ergane.api.compartilhado.exception.RecursoNaoEncontradoException;
import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import br.app.ergane.api.identidade.dto.AlterarNomeRequest;
import br.app.ergane.api.identidade.dto.ConfirmacaoSenhaRequest;
import br.app.ergane.api.identidade.dto.ContaDetalhesResponse;
import br.app.ergane.api.identidade.dto.ContaResumoResponse;
import br.app.ergane.api.identidade.dto.MembroEquipeResponse;
import br.app.ergane.api.identidade.service.ConfirmacaoSenhaService.Confirmacao;
import br.app.ergane.api.identidade.service.GestaoSessaoService.ResultadoAcao;
import br.app.ergane.api.identidade.service.GestaoSessaoService.SituacaoAcao;

@Service
public class ContaService {

    private static final List<PapelConta> PAPEIS_GESTORES = List.of(PapelConta.PROPRIETARIO, PapelConta.ADMINISTRADOR);

    private final ContaRepository contaRepository;
    private final AcessoNegocioRepository acessoNegocioRepository;
    private final ConfirmacaoSenhaService confirmacaoSenhaService;

    public ContaService(ContaRepository contaRepository, AcessoNegocioRepository acessoNegocioRepository,
                        ConfirmacaoSenhaService confirmacaoSenhaService) {
        this.contaRepository = contaRepository;
        this.acessoNegocioRepository = acessoNegocioRepository;
        this.confirmacaoSenhaService = confirmacaoSenhaService;
    }

    @Transactional
    public ContaCriada criarComProprietario(UUID usuarioId, String nome) {
        Conta conta = contaRepository.saveAndFlush(new Conta(nome));

        //automaticamente cria o acesso do usuário que criou a conta como proprietário
        AcessoNegocio acesso = acessoNegocioRepository.saveAndFlush(
                new AcessoNegocio(usuarioId, conta.getId(), PapelConta.PROPRIETARIO));
        return new ContaCriada(conta.getId(), acesso.getId(), acesso.getPapel());
    }

    public record ContaCriada(UUID contaId, UUID acessoNegocioId, PapelConta papel) {

    }

    @Transactional(readOnly = true)
    public void validarAcesso(UUID usuarioId, UUID contaId) {
        if (!temAcesso(usuarioId, contaId)) {
            throw new RecursoNaoEncontradoException("Erro! Conta não encontrada.");
        }
    }

    @Transactional(readOnly = true)
    public boolean temAcesso(UUID usuarioId, UUID contaId) {
        return contaId != null && acessoNegocioRepository.temAcessoAtivo(usuarioId, contaId);
    }

    @Transactional(readOnly = true)
    public List<ContaResumoResponse> listarAutorizadas(UUID usuarioId) {
        return acessoNegocioRepository.listarAutorizadas(usuarioId);
    }

    @Transactional(readOnly = true)
    public ContaDetalhesResponse consultarContaAtiva(UsuarioAutenticado usuario, UUID contaId) {
        exigirContaSelecionada(usuario.contaAtivaId(), contaId);
        return acessoNegocioRepository.buscarDetalhesAutorizados(usuario.usuarioId(), contaId)
                .orElseThrow(this::contaNaoEncontrada);
    }

    @Transactional
    public ContaDetalhesResponse validarGestaoDaConta(UsuarioAutenticado usuario, UUID contaId) {
        exigirContaSelecionada(usuario.contaAtivaId(), contaId);
        confirmacaoSenhaService.bloquearUsuario(usuario.usuarioId());
        var sessao = confirmacaoSenhaService.bloquearSessaoAtual(usuario);
        exigirContaSelecionada(sessao.getContaAtivaId(), contaId);
        var acesso = acessoNegocioRepository.findByUsuarioIdAndContaIdAndAtivoTrue(usuario.usuarioId(), contaId)
                .orElseThrow(this::contaNaoEncontrada);
        if (!PAPEIS_GESTORES.contains(acesso.getPapel())) {
            throw contaNaoEncontrada();
        }
        return detalhes(buscarContaAtiva(contaId), acesso.getPapel());
    }

    @Transactional
    public ContaDetalhesResponse atualizarNome(UsuarioAutenticado usuario, UUID contaId, AlterarNomeRequest request) {
        ContaDetalhesResponse atual = validarGestaoDaConta(usuario, contaId);
        if (atual.papel() != PapelConta.PROPRIETARIO) {
            throw contaNaoEncontrada();
        }
        Conta conta = buscarContaAtiva(contaId);
        conta.renomear(request.nome());
        return detalhes(conta, atual.papel());
    }

    @Transactional(readOnly = true)
    public List<MembroEquipeResponse> listarEquipe(UsuarioAutenticado usuario, UUID contaId) {
        var conta = consultarContaAtiva(usuario, contaId);
        if (!PAPEIS_GESTORES.contains(conta.papel())) {
            throw acessoNaoEncontrado();
        }
        return acessoNegocioRepository.listarEquipeAutorizada(usuario.usuarioId(), contaId, PAPEIS_GESTORES)
                .stream()
                .map(membro -> new MembroEquipeResponse(membro.getAcessoId(), membro.getNome(), membro.getPapel(),
                        podeRevogar(membro.getPapelGestor(), membro.getPapel())))
                .toList();
    }

    private Conta buscarContaAtiva(UUID contaId) {
        return contaRepository.findById(contaId).filter(Conta::isAtiva).orElseThrow(this::contaNaoEncontrada);
    }

    private ContaDetalhesResponse detalhes(Conta conta, PapelConta papel) {
        return new ContaDetalhesResponse(conta.getId(), conta.getNome(), papel, conta.getFusoHorario());
    }

    private void exigirContaSelecionada(UUID selecionada, UUID solicitada) {
        if (selecionada == null) {
            throw new ContextoContaNaoSelecionadaException();
        }
        if (!selecionada.equals(solicitada)) {
            throw contaNaoEncontrada();
        }
    }

    private RecursoNaoEncontradoException contaNaoEncontrada() {
        return new RecursoNaoEncontradoException("Erro! Conta não encontrada.");
    }

    @Transactional
    public ResultadoAcao<Void> revogarAcesso(UsuarioAutenticado usuario, UUID contaId, UUID acessoId,
                                              ConfirmacaoSenhaRequest request) {
        UUID usuarioId = usuario.usuarioId();
        var papeis = acessoNegocioRepository.consultarPapeisParaRevogacao(contaId, usuarioId, acessoId)
                .orElseThrow(this::acessoNaoEncontrado);
        if (!podeRevogar(papeis.getPapelGestor(), papeis.getPapelAlvo())) {
            throw acessoNaoEncontrado();
        }

        Confirmacao confirmacao = confirmacaoSenhaService.confirmar(usuario, request.senha());
        if (confirmacao.situacao() != SituacaoAcao.SUCESSO) {
            return new ResultadoAcao<>(confirmacao.situacao(), null, confirmacao.segundosEspera());
        }

        List<AcessoNegocio> acessos = acessoNegocioRepository.bloquearAcessosParaRevogacao(contaId, usuarioId, acessoId);
        AcessoNegocio gestor = acessos.stream()
                .filter(acesso -> acesso.getUsuarioId().equals(usuarioId) && acesso.isAtivo())
                .findFirst().orElseThrow(this::acessoNaoEncontrado);
        AcessoNegocio alvo = acessos.stream()
                .filter(acesso -> acesso.getId().equals(acessoId))
                .findFirst().orElseThrow(this::acessoNaoEncontrado);
        if (!podeRevogar(gestor.getPapel(), alvo.getPapel()) || !temAcesso(usuarioId, contaId)) {
            throw acessoNaoEncontrado();
        }

        alvo.revogar();
        return ResultadoAcao.sucesso(null);
    }

    private boolean podeRevogar(PapelConta gestor, PapelConta alvo) {
        return switch (alvo) {
            case PROPRIETARIO -> false;
            case ADMINISTRADOR -> gestor == PapelConta.PROPRIETARIO;
            case FUNCIONARIO -> gestor == PapelConta.PROPRIETARIO || gestor == PapelConta.ADMINISTRADOR;
        };
    }

    private RecursoNaoEncontradoException acessoNaoEncontrado() {
        return new RecursoNaoEncontradoException("Erro! Acesso à conta não encontrado.");
    }

}
