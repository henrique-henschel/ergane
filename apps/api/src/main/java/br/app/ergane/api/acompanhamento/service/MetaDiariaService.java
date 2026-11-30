package br.app.ergane.api.acompanhamento.service;

import br.app.ergane.api.acompanhamento.dto.MetaDiariaRequest;
import br.app.ergane.api.acompanhamento.dto.MetaDiariaResponse;
import br.app.ergane.api.acompanhamento.model.MetaVendas;
import br.app.ergane.api.acompanhamento.repository.MetaVendasRepository;
import br.app.ergane.api.compartilhado.exception.RegraNegocioException;
import br.app.ergane.api.compartilhado.security.ContextoConta;
import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import br.app.ergane.api.identidade.service.ContaService;
import br.app.ergane.api.vendas.consulta.service.ConsultaVendasService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Objects;
import java.util.UUID;

@Service
public class MetaDiariaService {

    private final ContextoConta contexto;
    private final ContaService contas;
    private final MetaVendasRepository metas;
    private final ConsultaVendasService vendas;

    public MetaDiariaService(ContextoConta contexto, ContaService contas,
                             MetaVendasRepository metas, ConsultaVendasService vendas) {
        this.contexto = contexto;
        this.contas = contas;
        this.metas = metas;
        this.vendas = vendas;
    }

    @Transactional(readOnly = true)
    public MetaDiariaResponse consultar(UsuarioAutenticado usuario) {
        UUID contaId = contexto.getContaId();
        ZoneId fuso = contas.consultarContaAtiva(usuario, contaId).fusoHorario();
        LocalDate data = LocalDate.now(fuso);
        MetaVendas meta = metas.findByContaIdAndInicioAndFim(contaId, data, data).orElse(null);
        return resposta(data, fuso, meta);
    }

    @Transactional
    public MetaDiariaResponse salvar(UsuarioAutenticado usuario, MetaDiariaRequest dados) {
        UUID contaId = contexto.getContaId();
        ZoneId fuso = contas.validarGestaoDaConta(usuario, contaId).fusoHorario();
        LocalDate data = LocalDate.now(fuso);
        if (!data.equals(dados.data())) {
            throw new RegraNegocioException("O dia da meta mudou. Atualize os dados e tente novamente.");
        }

        MetaVendas meta = metas.findByContaIdAndInicioAndFim(contaId, data, data).orElse(null);
        Long versaoAtual = meta == null ? null : meta.getVersao();
        if (!Objects.equals(versaoAtual, dados.versao())) {
            throw new RegraNegocioException("A meta foi alterada. Atualize os dados e tente novamente.");
        }

        if (meta == null) {
            meta = new MetaVendas(contaId, data, data, dados.valorAlvo());
        } else {
            meta.alterarValorAlvo(dados.valorAlvo());
        }

        return resposta(data, fuso, metas.saveAndFlush(meta));
    }

    private MetaDiariaResponse resposta(LocalDate data, ZoneId fuso, MetaVendas meta) {
        return new MetaDiariaResponse(data, fuso, meta == null ? null : meta.getValorAlvo(),
                vendas.totalValidoNoDia(data), meta == null ? null : meta.getVersao());
    }
}
