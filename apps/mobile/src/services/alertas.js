export async function consultarAlertas(requisitar, pagina) {
  const dados = await requisitar(`/api/alertas?pagina=${pagina}`);
  if (!Array.isArray(dados?.registros) || typeof dados.temMais !== 'boolean') {
    throw new Error('Resposta de alertas inválida.');
  }
  return dados;
}
