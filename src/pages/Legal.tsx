// MODELO INICIAL: preencha os campos [ENTRE COLCHETES] e peça a revisão de um advogado antes de vender.
export const TERMS_VERSION = '2026-12-v1'
const DOCS = {
  termos: { title: 'Termos de uso', items: [
    ['Quem somos', 'O NEXFIT é uma plataforma da [RAZÃO SOCIAL DA DECILLION], CNPJ [PREENCHER], que permite a personal trainers ("Profissionais") gerenciar alunos, treinos e acompanhamento de resultados.'],
    ['Conta e acesso', 'Cada conta é pessoal e intransferível, e você é responsável por manter sua senha em sigilo. O acesso do aluno depende do plano mantido junto ao Profissional e pode ser bloqueado quando o plano vence, sem apagar o histórico.'],
    ['Pagamentos', 'A plataforma não processa pagamentos entre aluno e Profissional. Esses valores são combinados e recebidos diretamente por eles.'],
    ['Uso adequado', 'É proibido usar a plataforma para fins ilegais, tentar acessar dados de outras pessoas ou prejudicar o funcionamento do serviço.'],
    ['Saúde', 'As informações do NEXFIT (treinos, IMC, metas) são informativas e não substituem avaliação médica nem orientação profissional individual. Consulte um médico antes de iniciar atividades físicas.'],
    ['Suspensão', 'Contas que violem estes termos ou estejam com a assinatura vencida podem ser suspensas. Os dados não são apagados na suspensão.'],
    ['Mudanças e contato', 'Estes termos podem ser atualizados, e mudanças relevantes exigirão novo aceite. Contato: [E-MAIL DE SUPORTE].']] },
  privacidade: { title: 'Política de privacidade', items: [
    ['Quem é responsável', 'Para os dados dos alunos, o Profissional atua como controlador e a Decillion como operadora. Para os dados dos Profissionais, a Decillion é a controladora. Encarregado de dados: [NOME E E-MAIL].'],
    ['Dados coletados', 'Nome, e-mail, telefone, CPF, registros de treino (cargas, repetições e esforço), peso corporal e, nas próximas versões, hábitos como sono e hidratação. Dados de saúde são dados pessoais sensíveis e recebem cuidado especial.'],
    ['Para que usamos', 'Prestar o serviço, acompanhar a evolução do aluno, controlar planos e acesso, garantir segurança e cumprir obrigações legais.'],
    ['Com quem compartilhamos', 'Usamos provedores de infraestrutura (Supabase e Vercel) para hospedagem e autenticação. Não vendemos dados. Cada Profissional vê somente os dados dos próprios alunos.'],
    ['Por quanto tempo', 'Mantemos os dados enquanto a conta existir. Quando o aluno pede a exclusão, seus dados pessoais são anonimizados.'],
    ['Seus direitos', 'Você pode confirmar o tratamento, acessar, corrigir, exportar, pedir anonimização ou exclusão e revogar consentimento. No app, na aba Conta, o aluno exporta seus dados e solicita a exclusão. Demais pedidos: [E-MAIL DO ENCARREGADO].'],
    ['Segurança', 'O acesso é protegido por senha, a conexão é criptografada e as regras do banco isolam os dados de cada Profissional.'],
    ['Atualizações', 'Esta política pode mudar. Avisaremos no app quando houver mudança relevante.']] } }

export default function Legal({ doc }: { doc: 'termos' | 'privacidade' }) {
  const d = DOCS[doc]
  return <main className="app">
    <button onClick={() => { location.hash = '' }}>← Voltar</button>
    <h1 style={{ margin: '14px 0' }}>{d.title}</h1>
    {d.items.map(([h, t]) => <section key={h}><h2>{h}</h2><p>{t}</p></section>)}
    <p className="m" style={{ marginTop: 20 }}>Versão {TERMS_VERSION}</p>
  </main>
}
