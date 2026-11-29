# Acesso ao Swagger da Ergane

O Swagger de staging usa HTTP Basic com um usuário técnico por integrante. O endereço planejado é `https://api-staging.ergane.app.br/swagger-ui/index.html`. Até o domínio estar ativo, use a URL HTTPS exibida no serviço do Render, com o caminho `/swagger-ui/index.html`.

## Gerar o hash

Em um terminal privado, use Java 21 e o JAR `spring-security-crypto` da versão resolvida pela API. Em `apps/api`, consulte a versão com `./mvnw dependency:tree -Dincludes=org.springframework.security:spring-security-crypto` (no PowerShell, use `.\mvnw.cmd`). O JAR fica no repositório local do Maven, normalmente em `~/.m2/repository/org/springframework/security/spring-security-crypto/`.

Salve o código abaixo em um arquivo temporário chamado `GerarHash.java`. Execute `java -cp "CAMINHO_PARA_O_JAR" GerarHash.java`, fora do console da IDE. O prompt oculta a senha e só o hash é impresso. Use uma senha forte e exclusiva, gerada por um gerenciador, com até 72 bytes em UTF-8.

```java
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import org.springframework.security.crypto.bcrypt.BCrypt;

class GerarHash {
    public static void main(String[] args) {
        var console = System.console();
        if (console == null) {
            throw new IllegalStateException("Use um terminal interativo.");
        }
        char[] senha = console.readPassword("Senha individual: ");
        if (senha == null) {
            return;
        }
        byte[] bytes = null;
        try {
            bytes = new String(senha).getBytes(StandardCharsets.UTF_8);
            if (bytes.length == 0 || bytes.length > 72) {
                throw new IllegalArgumentException("A senha deve ter entre 1 e 72 bytes.");
            }
            console.printf("%s%n", BCrypt.hashpw(bytes, BCrypt.gensalt(12)));
        } finally {
            Arrays.fill(senha, '\0');
            if (bytes != null) {
                Arrays.fill(bytes, (byte) 0);
            }
        }
    }
}
```

Digite a senha somente no prompt. Evite terminais compartilhados, logs e capturas de tela. Guarde a senha em um gerenciador e mantenha o hash apenas no segredo autorizado, fora do Git.

## Configurar no Render

No serviço de staging, abra **Environment** e defina `SPRING_PROFILES_ACTIVE=staging` e `ERGANE_SWAGGER_ENABLED=true`. Em **Secret Files**, crie `swagger-users.json`. A API lê o arquivo em `/etc/secrets/swagger-users.json` ao iniciar.

```json
{
  "users": [
    {
      "username": "desenvolvedor-a",
      "passwordHash": "<substituir pelo hash BCrypt gerado>"
    }
  ]
}
```

- **Cadastrar.** Acrescente uma entrada com identificador único e o hash BCrypt com custo 12, sem prefixo adicional. Use de 1 a 64 caracteres no identificador. Comece com letra minúscula ASCII ou dígito e use apenas esses caracteres, ponto, hífen ou sublinhado no restante.
- **Revogar.** Remova a entrada correspondente. Para remover o último acesso, desative o Swagger na mesma alteração.
- **Redefinir.** Substitua apenas o hash do integrante. A senha anterior deixa de valer após a aplicação da alteração.
- **Desativar.** Defina `ERGANE_SWAGGER_ENABLED=false`. Em produção, o perfil `prod` mantém a documentação desativada.

Use **Save and deploy** para aplicar alterações de usuários ou de ativação com o build existente. **Save only** aguarda um deploy posterior. A configuração é lida ao iniciar cada instância. A revogação passa a valer quando a troca de instâncias termina. Se a documentação estiver ativa e o arquivo estiver ausente, vazio ou inválido, a nova instância falha na inicialização. Se o deploy falhar, o Render pode manter a instância anterior com a lista antiga. [Variáveis e segredos no Render](https://render.com/docs/configure-environment-variables) · [Health checks do Render](https://render.com/docs/health-checks)

Mantenha o registro de cabeçalhos `Authorization` desativado na aplicação e no proxy. Se houver limitação de requisições na borda, aplique uma regra dedicada às tentativas de autenticação do Swagger e mantenha as sondas de saúde fora dessa regra. [Proteção contra DDoS no Render](https://render.com/articles/how-render-handles-ddos-attacks)

## Acessar e testar endpoints

1. Abra o Swagger pela URL HTTPS e informe sua credencial técnica na caixa de diálogo do navegador.
2. Para uma operação protegida, obtenha o `accessToken` pelo fluxo normal da Ergane. Se a operação exigir conta selecionada, use o token correspondente a essa conta.
3. Clique em **Authorize**, cole o JWT no campo `bearerAuth` e execute a operação. A API aplica as permissões e o isolamento da sessão comercial.

O navegador pode guardar e reenviar as credenciais Basic temporariamente. Em uma máquina compartilhada, use uma janela privativa e feche todas as janelas privativas ao terminar. Para confirmar uma revogação, faça uma nova requisição após o término do deploy.

Em desenvolvimento, selecione explicitamente o perfil `local` e acesse a documentação diretamente pelo endereço de loopback. Use `ERGANE_SWAGGER_ENABLED=false` para desativá-la nesse perfil.
