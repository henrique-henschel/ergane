import { Stack } from 'expo-router';
import { useState } from 'react';
import { DadosCadastro } from '../../components/DadosCadastro';
import { useMovimentoReduzido } from '../../hooks/useMovimentoReduzido';

export default function LayoutCadastro() {
  const movimentoReduzido = useMovimentoReduzido();
  const [dados, definirDados] = useState(null);
  const [erros, definirErros] = useState(null);
  const [nomeConta, definirNomeConta] = useState('');
  return (
    <DadosCadastro.Provider value={{ dados, definirDados, erros, definirErros, nomeConta, definirNomeConta }}>
      <Stack screenOptions={{ headerShown: false, animation: movimentoReduzido ? 'none' : 'default' }} />
    </DadosCadastro.Provider>
  );
}
