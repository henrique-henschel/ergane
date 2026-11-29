package br.app.ergane.api.compartilhado.desenvolvimento;

import br.app.ergane.api.catalogo.model.Categoria;
import br.app.ergane.api.catalogo.repository.CategoriaRepository;
import br.app.ergane.api.identidade.dto.CadastroRequest;
import br.app.ergane.api.identidade.dto.CadastroResponse;
import br.app.ergane.api.identidade.repository.UsuarioRepository;
import br.app.ergane.api.identidade.service.CadastroService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * Perfil local: na subida, cria o usuário de demonstração (ergane.demo.*) com uma conta e categorias,
 * se ainda não existir. Usado pela sessão de desenvolvimento do mobile e pelo Swagger.
 */
@Component
@Profile("local")
public class DadosDemonstracao implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DadosDemonstracao.class);
    private static final List<String> CATEGORIAS = List.of("Salgados", "Bebidas", "Doces");

    private final Environment ambiente;
    private final UsuarioRepository usuarioRepository;
    private final CadastroService cadastroService;
    private final CategoriaRepository categoriaRepository;

    public DadosDemonstracao(Environment ambiente, UsuarioRepository usuarioRepository,
                             CadastroService cadastroService, CategoriaRepository categoriaRepository) {
        this.ambiente = ambiente;
        this.usuarioRepository = usuarioRepository;
        this.cadastroService = cadastroService;
        this.categoriaRepository = categoriaRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments argumentos) {
        String email = ambiente.getProperty("ergane.demo.email");
        String senha = ambiente.getProperty("ergane.demo.senha");
        if (!AmbienteLocal.ativo(ambiente) || email == null || email.isBlank() || senha == null) {
            return;
        }
        if (usuarioRepository.findByEmailNormalizado(email).isPresent()) {
            return;
        }

        CadastroResponse cadastro = cadastroService.cadastrar(new CadastroRequest(
                ambiente.getProperty("ergane.demo.nome", "Demonstração"),
                email,
                senha,
                ambiente.getProperty("ergane.demo.nome-conta", "Negócio de demonstração")));

        UUID contaId = cadastro.conta().contaId();
        CATEGORIAS.forEach(nome -> categoriaRepository.save(new Categoria(contaId, nome)));
        log.info("Perfil local: usuário de demonstração {} criado com conta e categorias.", email);
    }

}
