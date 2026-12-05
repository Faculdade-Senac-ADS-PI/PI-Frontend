# Projeto Integrador — Plataforma de Serviços Autônomos

Bem-vindo(a)! Este repositório contém o **front-end** da plataforma de
divulgação de serviços e contratação de trabalhadores autônomos (no estilo do
GetNinjas e do LinkedIn). O objetivo deste projeto é ser uma base de código
**fácil de entender e editar**, mesmo para quem nunca teve contato com
programação web.

> **Importante:** O **back-end** (API com dados e regras de negócio) será
> desenvolvido **separadamente, em Java (Spring Boot)**, em outro repositório. Este projeto
> já está preparado para se conectar a essa API.

---

## 1. O que preciso saber antes de começar?

Muito pouco! Recomendamos que você leia este README inteiro antes de mexer no
código. As seções a seguir explicam, em linguagem simples, as peças que formam
este projeto.

### O que é React?

React é uma biblioteca JavaScript usada para construir **interfaces** (telas).
Com ele, você escreve páginas como se fossem pequenos blocos de construção
chamados **componentes**. Um componente é uma função que devolve HTML.

Exemplo — um componente de saudação:

```jsx
function Saudacao() {
  return <h1>Olá, mundo!</h1>
}
```

Esse componente pode ser usado em qualquer lugar da página:

```jsx
return <Saudacao />
```

A magia do React é que, quando os dados mudam, apenas a parte certa da tela é
atualizada automaticamente. Você não precisa "recarregar" a página.

### O que é Vite?

Vite é a ferramenta usada para **iniciar o projeto, exibi-lo no navegador e
gerar a versão final** do site. Quando você roda `pnpm dev`, o Vite abre o
site localmente e atualiza a tela automaticamente a cada mudança que você
salva.

### JavaScript embutido no HTML (JSX)

No React, escrevemos HTML dentro do JavaScript usando uma sintaxe chamada
**JSX**. A única diferença prática é que, para usar JavaScript dentro do JSX,
abrimos chaves `{}`:

```jsx
const nome = "Ana"
return <h1>Olá, {nome}!</h1>
```

### TypeScript

O projeto é escrito em **TypeScript**: o JavaScript com **tipos**. Os tipos descrevem o formato dos dados
(por exemplo, o que a API devolve em `src/api/tipos.ts`) e o editor avisa de erros antes mesmo de rodar o site.
Os arquivos têm extensão `.ts` (só código) e `.tsx` (código com JSX). Para conferir os tipos:

```bash
pnpm typecheck
```

O CI roda esse comando em todo pull request.

---

## 2. Como rodar o projeto?

Instale o **Node.js** (versão LTS) em https://nodejs.org.

Este projeto usa o **pnpm** para instalar as dependências (em vez do `npm`, que
vem junto com o Node). Ele é mais rápido, ocupa menos espaço no disco e não
deixa o código usar bibliotecas que não estão declaradas no `package.json`.
Para ativá-lo, rode **uma única vez** no computador:

```bash
corepack enable
```

> O `corepack` já vem com o Node e baixa sozinho a versão do pnpm fixada no
> `package.json` (campo `"packageManager"`). Se der erro de permissão no
> Windows, abra o terminal como administrador ou use `npm install -g pnpm`.

Depois, no terminal, dentro da pasta do projeto:

```bash
# 1. Instala todas as dependências (faz uma única vez)
pnpm install

# 2. Inicia o servidor de desenvolvimento
pnpm dev
```

> **Não use `npm install` neste projeto.** Ele cria um `package-lock.json`
> que conflita com o `pnpm-lock.yaml`. Se ele aparecer, apague-o.

O Vite mostrará um endereço (normalmente `http://localhost:5173`). Abra esse
endereço no navegador. Ao editar qualquer arquivo, a página recarrega
automaticamente.

Outros comandos úteis:

| Comando          | O que faz                                      |
| ---------------- | ---------------------------------------------- |
| `pnpm dev`       | Roda o site localmente (ambiente de desenvolvimento) |
| `pnpm build`     | Gera a versão final do site (pasta `dist/`)    |
| `pnpm preview`   | Exibe a versão final gerada                    |
| `pnpm typecheck` | Confere os tipos do TypeScript                 |
| `pnpm lint`      | Verifica o código em busca de problemas        |
| `pnpm test`      | Roda os testes automatizados (Vitest)          |
| `pnpm test:watch` | Roda os testes e repete a cada alteração      |
| `pnpm e2e`       | Roda os testes de ponta a ponta (Playwright)   |
| `pnpm add <pacote>` | Instala uma nova biblioteca                 |

---

## 3. As bibliotecas (dependências) e por que usamos cada uma

Tudo que o projeto usa está listado no arquivo `package.json`. As principais:

| Biblioteca      | Papel                                                                  |
| --------------- | ---------------------------------------------------------------------- |
| **React**       | Cria as telas (componentes) e reage a mudanças de dados.               |
| **Vite**        | Servidor de desenvolvimento, compilação e otimização do site.          |
| **React Router**| Cuida da **navegação entre páginas** (links e endereços da URL).       |
| **React Query** | **Busca e mantém dados atualizados** vindo da API de forma organizada. |
| **Axios**       | Faz as **requisições HTTP** para o back-end Java (GET, POST, PUT...).|
| **Tailwind CSS**| Ensina a **estilizar** (cores, espaçamentos) usando classes no HTML.   |
| **shadcn/ui**   | Conjunto de **componentes prontos** (botões, campos, cards...).        |
| **Lucide**      | Pacote de **ícones** (ícones de busca, perfil, estrela etc.).          |

### 3.1 React Router — as rotas (páginas)

As telas e seus endereços estão definidos em `src/App.tsx`. Cada rota aponta
para um arquivo dentro de `src/pages/`.

| Endereço (URL)                      | Página                        | Arquivo                  |
| ----------------------------------- | ----------------------------- | ------------------------ |
| `/`                                 | Página inicial                | `src/pages/Home.tsx`     |
| `/buscar`                           | Busca de profissionais        | `src/pages/SearchWorkers.tsx` |
| `/buscar/categoria/:categoryId`     | Busca por categoria           | `src/pages/SearchWorkers.tsx` |
| `/profissional/:id`                 | Perfil de um profissional     | `src/pages/WorkerDetail.tsx`  |
| `/login`                            | Login                         | `src/pages/Login.tsx`    |
| `/cadastro`                         | Criação de conta              | `src/pages/Register.tsx` |
| `/perfil`                           | Edição do próprio perfil      | `src/pages/Profile.tsx`  |
| `/dashboard`                        | Painel do usuário             | `src/pages/Dashboard.tsx`|

Para criar uma página nova:

1. Crie o arquivo em `src/pages/` (ex.: `NovaPagina.tsx`).
2. Adicione uma rota em `src/App.tsx`:

```jsx
<Route path="/minha-rota" element={<NovaPagina />} />
```

Navegar de um lugar para outro dentro do código é feito com o componente
`Link` (semelhante a um link HTML):

```jsx
<Link to="/minha-rota">Ir para minha rota</Link>
```

Para capturar o valor da URL: `/profissional/:id` — o `:id` é o parâmetro.
Dentro da página, lê-se com:

```jsx
import { useParams } from "react-router-dom"
const { id } = useParams()
```

### 3.2 React Query — buscando dados da API

React Query guarda os dados "em cache" e os mantém atualizados. Os pedidos de
dados ficam concentrados em `src/hooks/useWorkers.ts`:

```js
import { useQuery } from "@tanstack/react-query"
import { workerService } from "@/api/client"

export function useWorkers() {
  return useQuery({
    queryKey: ["workers"],                    // nome do dado buscado
    queryFn: () => workerService.list(),      // função que busca na API
  })
}
```

Para usar em uma página:

```jsx
const { data, isLoading, isError } = useWorkers()
```

- `data`    → os dados que a API devolveu
- `isLoading` → true enquanto os dados carregam (use para mostrar um "carregando…")
- `isError` → true se a requisição falhou

### 3.3 Axios — falando com o back-end Java

Toda comunicação com o back-end passa por `src/api/client.ts`. Ali existe um
"cliente" (objeto configurado do axios) que já:

- aponta para a URL da API (definida no arquivo `.env`);
- envia o **token de autenticação** automaticamente em cada requisição.

O arquivo também organiza os **serviços** por assunto:
`authService` (login/cadastro), `workerService` (profissionais),
`categoryService` (categorias), `userService` (usuários) e
`contractService` (contratos).

### 3.4 Tailwind CSS — estilizando sem CSS complicado

O Tailwind oferece **classes prontas** que você coloca direto no HTML. Exemplos:

| Classe                 | Efeito                               |
| ---------------------- | ------------------------------------ |
| `bg-primary`           | Fundo com a cor principal do site    |
| `text-muted-foreground`| Texto com cor suave (esmaecido)      |
| `p-4`                  | Espaçamento interno de 1rem em todos os lados |
| `mt-2`                 | Margem superior pequena              |
| `flex`                 | Coloca os elementos em linha          |
| `rounded-lg`           | Cantos arredondados                  |
| `hover:shadow-md`      | Sombra (ao passar o mouse)           |

Os "tons" de cor (`primary`, `muted`, `destructive`...) são definidos no
arquivo `src/index.css`, nas variáveis CSS. Mudar a cor principal do site é
trocar a variável `--primary` lá.

### 3.5 shadcn/ui — componentes prontos

Os componentes prontos ficam em `src/components/ui/`. Exemplos: `Button`
(botão), `Card` (cartão), `Input` (campo de texto), `Badge` (etiqueta),
`Avatar` (foto de perfil), `DropdownMenu` (menu suspenso).

Como usar um componente shadcn (ex.: um botão):

```jsx
import { Button } from "@/components/ui/button"

<Button>Cadastre-se</Button>
```

**Como adicionar um novo componente shadcn:**

```bash
pnpm dlx shadcn@latest add nome-do-componente
```

Ex.: `pnpm dlx shadcn@latest add dialog`. O comando cria o arquivo automaticamente
na pasta `src/components/ui/`. Você pode consultar a lista de componentes em:
https://ui.shadcn.com/docs/components

> O shadcn deste projeto está configurado para **TypeScript** (gera arquivos
> `.tsx`). Essa configuração está salva no arquivo `components.json`
> (campo `"tsx": true`). Não altere esse arquivo sem necessidade.

---

## 4. Estrutura de pastas

```
projetointegrador/
├── index.html               # A página HTML base que abre no navegador
├── src/                     # Todo o código do site fica aqui
│   ├── main.tsx             # "Ponto de entrada": monta o React e os provedores
│   ├── App.tsx              # Define as rotas (páginas) do site
│   ├── index.css            # Tailwind + cores/estilos globais do tema
│   │
│   ├── api/
│   │   └── client.ts        # Configuração do Axios + chamadas à API
│   │
│   ├── components/
│   │   ├── ui/              # Componentes shadcn (gerenciados pelo CLI)
│   │   ├── layout/          # Navbar (menu superior) e Footer (rodapé)
│   │   └── shared/          # Componentes reutilizados: Cartões de profissional
│   │
│   ├── contexts/
│   │   └── AuthContext.tsx  # Guarda o usuário logado (login/logout/cadastro)
│   │
│   ├── hooks/
│   │   └── useWorkers.ts    # Hooks do React Query (busca de dados)
│   │
│   ├── lib/
│   │   └── utils.ts         # Função auxiliar do shadcn
│   │
│   ├── api/
│   │   ├── client.ts        # Conexão com a API (token JWT, erros)
│   │   ├── adapters.ts      # Converte os dados da API para as telas
│   │   └── tipos.ts         # Tipos das respostas e dos envios da API
│   │
│   └── pages/               # Uma pasta = uma tela (rota) do site
│       ├── Home.tsx
│       ├── Login.tsx
│       ├── Register.tsx
│       ├── SearchWorkers.tsx
│       ├── WorkerDetail.tsx
│       ├── Profile.tsx
│       ├── Dashboard.tsx
│       └── NotFound.tsx
│
├── components.json          # Configuração do shadcn (tsx: true = TypeScript)
├── tsconfig.json            # Configuração do TypeScript (inclui o atalho @/ para a pasta src)
├── tailwind.config.js       # Configuração do Tailwind CSS
├── vite.config.ts           # Configuração do Vite (atalho @ e plugin React)
└── package.json             # Lista de dependências e comandos
```

---

## 5. Mapeando o fluxo: como as telas funcionam

### 5.1 A página inicial (`Home.tsx`)

Mostra a capa (hero), as categorias de serviços e profissionais em destaque.
Essas seções são componentes dentro da página (`Hero`, `Categories`,
`FeaturedWorkers`).

### 5.2 Busca de profissionais (`SearchWorkers.tsx`)

- Lê a categoria da URL (`/buscar/categoria/eletrica`).
- Lê o texto de busca da URL (`/buscar?search=encanador`).
- Carrega os profissionais da API (`GET /profissionais/`), filtra por cidade,
  nota e texto e monta a grade de `<WorkerCard>`.
- Para testar a busca, digite algo no campo (ex.: "eletricista").

### 5.3 Página do profissional (`WorkerDetail.tsx`)

- Lê o `id` da URL (`/profissional/3`).
- Busca o profissional correspondente e mostra o perfil completo.

### 5.4 Login e Cadastro (`Login.tsx`, `Register.tsx`)

- Os formulários guardam os valores digitados em um **estado** (variáveis com
  `useState`).
- Ao enviar, chamam `login(...)` ou `register(...)` do `AuthContext`.
- Se o back-end estiver indisponível, a resposta será de erro (exibimos a
  mensagem no próprio formulário).

### 5.5 Menu de usuário e perfil (`Navbar`, `Dashboard`, `Profile`)

- O `AuthContext` guarda o usuário logado em memória e no `localStorage`,
  então a sessão continua mesmo ao atualizar a página.
- Páginas como `/perfil` e `/dashboard` são **protegidas**: se não há usuário
  logado, o React Router redireciona para `/login` (veja `ProtectedRoute` em
  `App.tsx`).

---

## 6. Dados reais da API

O site não usa mais dados de exemplo: tudo vem da API Spring Boot
(repositório `PI-Backend`). Para ver profissionais na busca localmente, rode
no back-end `./mvnw spring-boot:run -Dspring-boot.run.arguments=--popular-demo` (cria perfis fictícios de
Fortaleza, marcados como "demonstração").

| Arquivo | Papel |
| --- | --- |
| `src/api/client.ts` | Axios com o token JWT, renovação automática do token e mensagens de erro |
| `src/api/adapters.ts` | Converte a resposta da API (em português) para o formato das telas |
| `src/hooks/useWorkers.ts` | Consultas com React Query: profissionais, categorias e estatísticas |
| `src/contexts/AuthContext.tsx` | Login, cadastro, perfil, foto e exclusão de conta |

---

## 7. Conectando ao back-end

1. Rode a API (`./mvnw spring-boot:run` no PI-Backend, porta 8000).
2. Crie o arquivo `.env` a partir do exemplo e confira o endereço:

```bash
cp .env.example .env
```

```env
VITE_API_URL=http://localhost:8000/api/v1
```

3. `pnpm dev` e abra <http://localhost:5173>. A API já aceita esse
   endereço no CORS.

Rotas usadas pelo site:

| Tela | Rotas da API |
| --- | --- |
| Login / cadastro | `POST /auth/login/`, `POST /auth/register/`, `GET /auth/profile/` |
| Início e busca | `GET /profissionais/`, `GET /categorias/`, `GET /estatisticas/` |
| Perfil do profissional | `GET /profissionais/{id}/`, `POST /contratacoes/` |
| Painel | `GET /contratacoes/`, `POST /contratacoes/{id}/{acao}/`, `GET/POST/PATCH/DELETE /servicos/` |
| Meu perfil | `PATCH /auth/profile/` (dados e foto), `DELETE /auth/profile/` |

### Publicação

O site é publicado na **Vercel** (o `vercel.json` já configura o Vite e as
rotas do React Router). Configure no painel a variável
`VITE_API_URL=https://chamaserv-api.onrender.com/api/v1`. O passo a passo
completo está no `DEPLOY.md` do repositório PI-Backend.

---

## 8. Fluxo de trabalho para quem está aprendendo

1. **Abra o projeto no editor** (VS Code).
2. **Rode `pnpm dev`** e mantenha o navegador aberto.
3. **Ache o arquivo da página** que quer mudar (seção 3.1 mostra onde).
4. **Mude algo simples** (um texto, uma cor) e salve — a tela atualiza na hora.
5. Consulte este README sempre que tiver dúvida sobre onde está cada coisa.

### Erros comuns e soluções

| Problema                                   | Solução                                                        |
| ------------------------------------------ | --------------------------------------------------------------- |
| `pnpm install` demora ou falha             | Verifique a conexão, o Node.js LTS e se rodou `corepack enable`. |
| A página não atualiza após salvar          | Confira se o terminal do `pnpm dev` continua rodando.           |
| Site abre, mas diz "rede/erro" na busca    | A API não está rodando ou o `VITE_API_URL` está errado.        |
| Componente não aparece                     | Verifique o nome do import (archivo/componente).                |

---

## 8.1 Testes automatizados

Os testes usam **Vitest** (o executor, compatível com o Vite), **Testing Library**
(renderiza as telas e age como uma pessoa: digita, clica, lê o que aparece) e um
navegador simulado (jsdom). Eles ficam ao lado do código testado, em arquivos
`*.test.ts` / `*.test.tsx`.

```bash
pnpm test         # roda tudo uma vez (é o que o CI faz)
pnpm test:watch   # roda de novo a cada alteração salva
```

O que está coberto:

| Área | O que os testes verificam |
| --- | --- |
| `api/adapters`, `api/client` | Conversão da API para as telas, renovação de token compartilhada, mensagens de erro |
| `contexts` | Login, cadastro, perfil e exclusão de conta; troca e persistência do tema |
| `hooks/useWorkers` | Consultas de profissionais, categorias e estatísticas |
| `components/shared` | Cartões de profissional e categoria, estrelas de avaliação |
| `pages` | Login, Cadastro, Painel (pedidos, ações, avaliação, serviços), Busca, Perfil público (pedido de orçamento) e Perfil |
| `App` | Rotas protegidas, páginas públicas, 404 e menu do cabeçalho |

Como escrever um teste novo:

1. Crie `NomeDaPagina.test.tsx` ao lado da página.
2. No topo, troque as chamadas HTTP por funções falsas — as respostas vêm de `src/test/fixtures.ts`:

   ```tsx
   vi.mock("@/api/client", async (original) =>
     (await import("@/test/mockClient")).mockDoClient(await original())
   )
   ```
3. Use `renderizar(<Pagina />, { rota: "/caminho" })` e, para simular alguém logado, `logarComo(usuarioApi())`.
4. Prefira buscar elementos pelo que a pessoa vê (`getByRole`, `getByLabelText`) em vez de classes CSS.

Os testes **não** precisam do back-end rodando: a API é sempre simulada. Os testes de
ponta a ponta com navegador real estão na seção seguinte.

### Testes de ponta a ponta (E2E)

Com **Playwright**, um Chromium de verdade abre o site (build de produção) e percorre
os fluxos como uma pessoa: busca, perfil do profissional, login e envio de um pedido.
Ficam na pasta `e2e/`.

```bash
pnpm exec playwright install chromium   # só na primeira vez (baixa o navegador, ~120 MB)
pnpm e2e                                # gera o build em modo e2e e roda os testes
```

A API é **simulada na rede** (`e2e/api.ts`), então não é preciso subir o back-end nem o
banco. O modo `e2e` (arquivo `.env.e2e`) aponta o site para essa API de mentira.
Se a tela chamar uma rota que a simulação não conhece, ela responde 501 e o erro fica visível no teste,
assim uma chamada esquecida não passa despercebida. No CI há um job separado (`Testes E2E`) que guarda
o relatório se algo falhar.

---

## 9. Próximos passos sugeridos (idéias de evolução)

- Portfólio com fotos dos trabalhos dos profissionais.
- Chat entre cliente e profissional.
- Recuperação de senha por e-mail.
- Notificações por e-mail quando um pedido muda de status.

---

## Resumo dos comandos mais importantes

```bash
pnpm install    # instala as dependências (1ª vez / após pull)
pnpm dev        # abre o site localmente em desenvolvimento
pnpm build      # gera a versão final em dist/
pnpm lint       # verifica problemas no código
pnpm test       # roda os testes automatizados
pnpm e2e        # testes de ponta a ponta (Playwright)
pnpm dlx shadcn@latest add <componente>   # adiciona um componente pronto
```

Bons estudos! Qualquer dúvida, procure o professor monitor ou colegas do time
de front-end. A melhor forma de aprender é abrir o código e experimentar.