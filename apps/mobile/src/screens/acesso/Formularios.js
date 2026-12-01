import { useRef, useState } from 'react';
import { useIsFocused } from 'expo-router';
import { Keyboard, StyleSheet, Text, View } from 'react-native';

import { espaco, grade, medida, tipo } from '../../../theme';
import { Tocavel } from '../../components/Tocavel';
import { useProtegerFormulario } from '../../hooks/useProtegerFormulario';
import {
  Botao,
  Campo,
  ErroOperacao,
  EtapasCadastro,
  Nota,
  TelaAcesso,
  Titulo,
  useOperacao,
  useTemaAcesso,
} from './componentes';

const propsEmail = {
  autoCapitalize: 'none',
  autoComplete: 'email',
  autoCorrect: false,
  keyboardType: 'email-address',
  placeholder: 'voce@email.com',
};

function validarEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ? undefined
    : 'Digite um e-mail válido, como rosa@email.com.';
}

function validarSenhaDeAcesso(senha) {
  if (!senha) return 'Informe sua senha.';
  if (Array.from(senha).length > 128) return 'Informe uma senha de até 128 caracteres.';
}

function useFormulario(iniciais, errosIniciais) {
  const [valores, setValores] = useState(iniciais);
  const [erros, setErros] = useState(errosIniciais ?? {});
  const operacao = useOperacao();

  function campo(nome) {
    return {
      value: valores[nome],
      editable: !operacao.carregando,
      erro: erros[nome] || operacao.erro?.campos?.[nome],
      onChangeText: (texto) => {
        setValores((anterior) => ({ ...anterior, [nome]: texto }));
        setErros((anteriores) => ({ ...anteriores, [nome]: undefined }));
        operacao.limparErro();
      },
    };
  }

  function enviar(validar, acao) {
    const falhas = validar(valores);
    setErros(falhas);
    if (Object.values(falhas).some(Boolean)) return;
    Keyboard.dismiss();
    return operacao.executar(() => acao(valores));
  }

  return {
    ...operacao,
    campo,
    enviar,
    alterado: Object.keys(iniciais).some((nome) => valores[nome] !== iniciais[nome]),
  };
}

export function Entrar({ onVoltar, onEntrar, onBiometria, mensagem }) {
  const form = useFormulario({ email: '', senha: '' });
  const senhaRef = useRef(null);

  function enviar() {
    form.enviar(
      ({ email, senha }) => ({
        email: validarEmail(email),
        senha: validarSenhaDeAcesso(senha),
      }),
      ({ email, senha }) => onEntrar({ email: email.trim(), senha }),
    );
  }

  return (
    <TelaAcesso
      onVoltar={onVoltar}
      bloqueiaVoltar={form.carregando}
      rodape={(
        <>
          <Botao carregando={form.carregando} onPress={enviar}>Entrar</Botao>
          {onBiometria && (
            <Botao variante="secundario" icone="face" onPress={onBiometria} desabilitado={form.carregando}>
              Entrar com biometria
            </Botao>
          )}
        </>
      )}
    >
      <Titulo titulo="Que bom te ver" subtitulo="Entre com o e-mail da sua conta." />
      <View style={styles.formulario}>
        {mensagem && <Nota>{mensagem}</Nota>}
        <Campo rotulo="E-mail" {...propsEmail} {...form.campo('email')}
          returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => senhaRef.current?.focus()} />
        <Campo
          rotulo="Senha"
          inputRef={senhaRef}
          senha
          autoComplete="current-password"
          returnKeyType="go"
          onSubmitEditing={enviar}
          {...form.campo('senha')}
        />
        <EsqueciSenha />
        <ErroOperacao erro={form.erro} alternativa="Não foi possível entrar. Tente de novo." />
        <Nota>Para usar a biometria, entre uma vez com a senha neste aparelho. Depois ela desbloqueia o app.</Nota>
      </View>
    </TelaAcesso>
  );
}

/** Link "Esqueci minha senha" (Entrar.png). A recuperação ainda não existe na API: o toque explica. */
function EsqueciSenha() {
  const tema = useTemaAcesso();
  const [aberto, definirAberto] = useState(false);
  return (
    <View style={styles.esqueci}>
      <Tocavel accessibilityRole="button" accessibilityState={{ expanded: aberto }} escala={false}
        onPress={() => definirAberto((atual) => !atual)} style={styles.link}>
        <Text style={[tipo.apoioForte, { color: tema.link }]}>Esqueci minha senha</Text>
      </Tocavel>
      {aberto && <Nota tipoNota="atencao">A recuperação de senha ainda não está disponível no app. Fale com quem administra o negócio.</Nota>}
    </View>
  );
}

export function CriarConta({ onVoltar, onContinuar, dados, errosIniciais }) {
  const emailRef = useRef(null);
  const senhaRef = useRef(null);
  const form = useFormulario({
    nome: dados?.nome ?? '',
    email: dados?.email ?? '',
    senha: dados?.senha ?? '',
  }, errosIniciais);
  const emFoco = useIsFocused();
  useProtegerFormulario({ alterado: emFoco && form.alterado, ocupado: false });

  function enviar() {
    form.enviar(
      ({ nome, email, senha }) => {
        const tamanhoSenha = Array.from(senha).length;
        return {
          nome: nome.trim() ? undefined : 'Informe seu nome.',
          email: validarEmail(email),
          senha: tamanhoSenha < 8 || tamanhoSenha > 128 ? 'Use de 8 a 128 caracteres.' : undefined,
        };
      },
      ({ nome, email, senha }) => onContinuar({ nome: nome.trim(), email: email.trim(), senha }),
    );
  }

  return (
    <TelaAcesso
      onVoltar={onVoltar}
      bloqueiaVoltar={form.carregando}
      rodape={<Botao carregando={form.carregando} onPress={enviar}>Continuar</Botao>}
    >
      <EtapasCadastro etapa={1} />
      <Titulo titulo="Vamos criar sua conta" subtitulo="Leva menos de um minuto." />
      <View style={styles.formulario}>
        <Campo rotulo="Seu nome" autoComplete="name" autoCapitalize="words" {...form.campo('nome')}
          returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => emailRef.current?.focus()} />
        <Campo rotulo="E-mail" inputRef={emailRef} {...propsEmail} {...form.campo('email')}
          returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => senhaRef.current?.focus()} />
        <Campo
          rotulo="Crie uma senha"
          inputRef={senhaRef}
          senha
          autoComplete="new-password"
          placeholder="Mínimo de 8 caracteres"
          ajuda="Use 8 caracteres ou mais. Evite datas de aniversário."
          returnKeyType="next"
          onSubmitEditing={enviar}
          {...form.campo('senha')}
        />
        <ErroOperacao erro={form.erro} alternativa="Não foi possível continuar. Confira seus dados." />
      </View>
    </TelaAcesso>
  );
}

export function CriarNegocio({ onVoltar, onCriar, nomeInicial }) {
  const form = useFormulario({ nomeConta: nomeInicial ?? '' });
  const liberarSaida = useProtegerFormulario({ alterado: form.alterado, ocupado: form.carregando });

  function enviar() {
    form.enviar(
      ({ nomeConta }) => ({
        nomeConta: !nomeConta.trim() || Array.from(nomeConta.trim()).length > 100
          ? 'Informe um nome de até 100 caracteres.'
          : undefined,
      }),
      ({ nomeConta }) => onCriar(nomeConta.trim(), liberarSaida),
    );
  }

  return (
    <TelaAcesso
      onVoltar={onVoltar}
      bloqueiaVoltar={form.carregando}
      rodape={<Botao carregando={form.carregando} onPress={enviar}>Criar negócio</Botao>}
    >
      <EtapasCadastro etapa={2} />
      <Titulo titulo="Agora, seu negócio" />
      <View style={styles.formulario}>
        <Campo
          rotulo="Nome do negócio"
          ajuda="Esse nome identifica seu negócio no app."
          autoCapitalize="words"
          returnKeyType="done"
          onSubmitEditing={enviar}
          {...form.campo('nomeConta')}
        />
        <ErroOperacao erro={form.erro} alternativa="Não foi possível concluir o cadastro. Tente de novo." />
      </View>
    </TelaAcesso>
  );
}

const styles = StyleSheet.create({
  formulario: { gap: grade.campoTopo, paddingBottom: espaco.x4 },
  esqueci: { gap: espaco.x2, marginTop: -espaco.x4 },
  link: { minHeight: medida.alvoMinimo, justifyContent: 'center', alignSelf: 'flex-start' },
});
