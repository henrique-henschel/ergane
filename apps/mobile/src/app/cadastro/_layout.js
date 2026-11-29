import { Stack } from 'expo-router';
import { useState } from 'react';
import { DadosCadastro } from '../../components/DadosCadastro';

export default function LayoutCadastro() {
  const [dados, definirDados] = useState(null);
  const [erros, definirErros] = useState(null);
  const [nomeConta, definirNomeConta] = useState('');
  return (
    <DadosCadastro.Provider value={{ dados, definirDados, erros, definirErros, nomeConta, definirNomeConta }}>
      <Stack screenOptions={{ headerShown: false }} />
    </DadosCadastro.Provider>
  );
}
