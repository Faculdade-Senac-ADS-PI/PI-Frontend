import { Link } from "react-router-dom"
import { ArrowLeft, FileText, ShieldCheck } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import { Reveal } from "@/components/shared/Reveal"

const ATUALIZADO_EM = "30 de novembro de 2026"
const CONTATO = import.meta.env.VITE_CONTATO_EMAIL || ""

function Contato() {
  return CONTATO ? (
    <a href={`mailto:${CONTATO}`} className="text-primary underline-offset-4 hover:underline">
      {CONTATO}
    </a>
  ) : (
    <span>a equipe do projeto, pela Faculdade Senac Ceará</span>
  )
}

const PRIVACIDADE = [
  {
    titulo: "Quem somos",
    texto: (
      <>
        O ChamaServ é uma plataforma desenvolvida como Projeto Integrador do curso de
        Análise e Desenvolvimento de Sistemas da Faculdade Senac Ceará. Ela conecta
        contratantes a profissionais autônomos de Fortaleza e região. O encarregado pelo
        tratamento de dados pessoais (LGPD, art. 41) é Enzo de Oliveira Azevedo. Contato:{" "}
        <Contato />.
      </>
    ),
  },
  {
    titulo: "Quais dados coletamos",
    texto:
      "Nome, e-mail e senha (guardada apenas em forma criptografada) no cadastro. Se você preencher, também telefone, cidade, descrição, foto, profissão e anos de experiência. Nos pedidos, guardamos a mensagem enviada, o serviço, as datas e a avaliação. Não coletamos CPF, documentos nem dados de pagamento.",
  },
  {
    titulo: "Para que usamos",
    texto:
      "Para criar e proteger sua conta, exibir o perfil público dos profissionais, permitir pedidos de contratação entre as partes e mostrar as avaliações. A base legal é a execução do serviço que você solicitou (LGPD, art. 7º, V).",
  },
  {
    titulo: "O que fica público",
    texto:
      "Do profissional: nome, foto, profissão, cidade, descrição, serviços, preços e avaliações recebidas. Do cliente: apenas o primeiro nome junto das avaliações que escreveu. Telefone e e-mail nunca são públicos: eles só aparecem para a outra parte depois que um pedido é aceito.",
  },
  {
    titulo: "Com quem compartilhamos",
    texto:
      "Não vendemos nem cedemos dados. Usamos serviços de infraestrutura para hospedar o site (Vercel), a API (Render) e o banco de dados e as fotos (Supabase), que tratam os dados apenas para manter a plataforma funcionando.",
  },
  {
    titulo: "Segurança",
    texto:
      "Conexão sempre criptografada (HTTPS), senhas com hash, acesso por token com validade curta, limite de tentativas de login e controle de acesso por usuário em cada pedido.",
  },
  {
    titulo: "Seus direitos",
    texto: (
      <>
        Você pode ver e corrigir seus dados a qualquer momento na página{" "}
        <Link to="/perfil" className="text-primary underline-offset-4 hover:underline">
          Meu perfil
        </Link>
        , e excluir sua conta por lá. Na exclusão, seus dados pessoais são apagados e o
        histórico de pedidos fica anonimizado. Para outros pedidos (LGPD, art. 18), fale com{" "}
        <Contato />.
      </>
    ),
  },
]

const TERMOS = [
  {
    titulo: "O que é o ChamaServ",
    texto:
      "Uma plataforma que aproxima quem precisa de um serviço de quem o oferece. O ChamaServ não presta os serviços anunciados, não é empregador dos profissionais e não intermedeia pagamentos.",
  },
  {
    titulo: "Sua conta",
    texto:
      "As informações do cadastro devem ser verdadeiras. A conta é pessoal; você é responsável por manter a senha em segredo.",
  },
  {
    titulo: "Pedidos e pagamentos",
    texto:
      "O cliente envia um pedido, o profissional aceita ou recusa e, ao final, marca o serviço como concluído. Valor, prazo e forma de pagamento são combinados diretamente entre as partes.",
  },
  {
    titulo: "Avaliações",
    texto:
      "Só é possível avaliar um serviço concluído pela plataforma, uma única vez. Avaliações devem ser honestas e respeitosas; conteúdo ofensivo pode ser removido.",
  },
  {
    titulo: "Condutas proibidas",
    texto:
      "Publicar serviços ilegais, falsos ou enganosos, usar dados de outras pessoas sem autorização ou tentar acessar áreas e contas que não são suas.",
  },
  {
    titulo: "Projeto acadêmico",
    texto:
      "O ChamaServ é um projeto acadêmico em desenvolvimento e pode passar por mudanças ou ficar indisponível sem aviso.",
  },
]

export function LegalPage({ tipo }: { tipo: "privacidade" | "termos" }) {
  const privacidade = tipo === "privacidade"
  const secoes = privacidade ? PRIVACIDADE : TERMOS
  const Icone = privacidade ? ShieldCheck : FileText

  return (
    <div className="shell py-10 sm:py-14">
      <Reveal>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Início
        </Link>
        <span className="eyebrow mt-5">
          <Icone className="h-3.5 w-3.5 text-primary" />
          {privacidade ? "LGPD" : "Regras de uso"}
        </span>
        <h1 className="mt-4 font-display text-3xl font-bold sm:text-4xl">
          {privacidade ? "Política de privacidade" : "Termos de uso"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">Atualizado em {ATUALIZADO_EM}.</p>
      </Reveal>

      <Reveal delay={80}>
        <Card className="mt-8 max-w-3xl">
          <CardContent className="space-y-7 p-6 md:p-8">
            {secoes.map((secao) => (
              <section key={secao.titulo}>
                <h2 className="font-display text-base font-semibold text-foreground">
                  {secao.titulo}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{secao.texto}</p>
              </section>
            ))}
          </CardContent>
        </Card>
      </Reveal>
    </div>
  )
}

export function Privacidade() {
  return <LegalPage tipo="privacidade" />
}

export function Termos() {
  return <LegalPage tipo="termos" />
}

export default Privacidade
