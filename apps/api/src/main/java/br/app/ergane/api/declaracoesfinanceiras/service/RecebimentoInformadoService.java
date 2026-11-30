package br.app.ergane.api.declaracoesfinanceiras.service;

import br.app.ergane.api.compartilhado.model.FormaPagamento;
import br.app.ergane.api.compartilhado.security.ContextoConta;
import br.app.ergane.api.compartilhado.security.UsuarioAutenticado;
import br.app.ergane.api.declaracoesfinanceiras.dto.InformarRecebimentoRequest;
import br.app.ergane.api.declaracoesfinanceiras.dto.RecebimentoInformadoResponse;
import br.app.ergane.api.declaracoesfinanceiras.repository.RecebimentoInformadoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class RecebimentoInformadoService {

    private final RecebimentoInformadoRepository recebimentoRepository;
    private final ContextoConta contextoConta;

    public RecebimentoInformadoService(RecebimentoInformadoRepository recebimentoRepository,
                                       ContextoConta contextoConta) {
        this.recebimentoRepository = recebimentoRepository;
        this.contextoConta = contextoConta;
    }

    @Transactional
    public RecebimentoInformadoResponse informar(UsuarioAutenticado usuario,
                                                  UUID vendaId,
                                                  InformarRecebimentoRequest request) {
        FormaPagamento forma = request.formaInformada() == null
                ? null
                : FormaPagamento.valueOf(request.formaInformada());
        var resultado = recebimentoRepository.registrar(contextoConta.getContaId(), vendaId,
                usuario.usuarioId(), request.valor(), forma, request.dataOcorrencia());
        return new RecebimentoInformadoResponse(resultado.recebimentoId(), "DECLARADO",
                resultado.totalRecebido(), resultado.saldoEmAberto());
    }
}
