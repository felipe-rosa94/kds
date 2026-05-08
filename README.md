# KDS - Kitchen Display System

Sistema de acompanhamento de pedidos para cozinha, feito para operar em tempo real em telas de producao. O projeto organiza pedidos por setor, acompanha tempo de preparo, destaca pedidos urgentes e sincroniza atualizacoes entre clientes usando WebSocket.

> Projeto iniciado com apoio do [v0 da Vercel](https://v0.dev/) para acelerar a prototipacao da interface. A partir dessa base, fiz diversas alteracoes de regra de negocio, comunicacao em tempo real, fluxo operacional, responsividade, build e empacotamento. O projeto continua sendo mantido e evoluido por mim.

## Objetivo

Este KDS foi pensado para ambientes de restaurante, lanchonete, bar ou cozinha que precisam visualizar pedidos em uma tela dedicada, com atualizacao rapida e pouca friccao operacional.

A ideia principal e permitir que a equipe acompanhe o que precisa ser produzido, marque itens como prontos, filtre setores e identifique pedidos que passaram do tempo esperado.

## Principais recursos

- Painel de pedidos em tempo real via WebSocket.
- Cards de pedido com mesa, cliente, garcom, itens, subitens e observacoes.
- Controle de status: pendente, em producao e produzido.
- Marcacao individual de itens produzidos.
- Avanco automatico do pedido conforme itens sao marcados.
- Filtro por setor de visualizacao.
- Contadores por status e total de pedidos.
- Destaque visual para pedidos urgentes com base em limite configuravel.
- Acao de desfazer para restaurar alteracoes recentes.
- Modo tela cheia para uso em monitores de cozinha.
- Layout responsivo com densidade compacta para telas menores.
- Controle de volume para aviso sonoro de novos pedidos.
- Servidor WebSocket proprio em Node.js.
- Build standalone para distribuicao do sistema.

## Stack

- **Next.js** com App Router
- **React**
- **TypeScript**
- **Zustand** para estado global
- **WebSocket (`ws`)** para sincronizacao em tempo real
- **Tailwind CSS**
- **Radix UI / shadcn/ui** como base de componentes
- **Lucide React** para icones
- **Dexie / IndexedDB** preparado para persistencia local
- **Node.js** para o servidor WebSocket e execucao standalone

## Como funciona

O front-end roda em Next.js e se conecta ao servidor WebSocket. Quando um pedido e criado, atualizado, removido ou tem seu status alterado, a mensagem e normalizada pelo servidor e distribuida para os clientes conectados.

Fluxo resumido:

1. Um cliente autorizado se conecta ao WebSocket.
2. O KDS solicita a lista de pedidos do setor configurado.
3. O servidor transmite eventos de pedidos para os clientes.
4. O painel atualiza o estado local com Zustand.
5. A interface reordena, filtra e destaca pedidos conforme status, setor e tempo.

## Estrutura do projeto

```text
app/
  api/orders/          Rotas HTTP desativadas, mantendo a API orientada a WebSocket
  layout.tsx           Layout global da aplicacao
  page.tsx             Entrada principal do painel KDS

components/
  kitchen/             Componentes especificos do painel de cozinha
  ui/                  Componentes reutilizaveis da interface

hooks/                 Hooks de responsividade, storage e temporizador
lib/                   Store, tipos, utilitarios, som e mock de pedidos
database/              Configuracao Dexie / IndexedDB
scripts/               Scripts de preparacao do build standalone
public/                Assets publicos

ws-server.js           Servidor WebSocket principal
build.bat              Automacao de build, versao, pacote e distribuicao local
```

## Requisitos

- Node.js
- npm

## Configuracao

Crie um arquivo `.env` na raiz do projeto seguindo este modelo:

```env
NEXT_PUBLIC_WS_URL=http://localhost:3005?client=a2Rz
NEXT_PUBLIC_VERSION=1.0.20
WS_PORT=3005
PORT=3030
```

Observacao: o front-end salva o IP/host do servidor no storage do navegador para conectar no WebSocket usando a porta configurada.

## Rodando em desenvolvimento

Instale as dependencias:

```bash
npm install
```

Inicie o Next.js e o servidor WebSocket juntos:

```bash
npm run dev
```

Por padrao:

- Aplicacao: `http://localhost:3030`
- WebSocket: `ws://localhost:3005`

Tambem e possivel iniciar cada parte separadamente:

```bash
npm run dev:next
npm run dev:ws
```

## Build e execucao

Gerar build standalone:

```bash
npm run build
```

Executar a versao standalone:

```bash
npm start
```

Executar Next.js em modo production junto com WebSocket local:

```bash
npm run start:local
```

## Scripts disponiveis

| Script | Descricao |
| --- | --- |
| `npm run dev` | Inicia Next.js e WebSocket em paralelo |
| `npm run dev:next` | Inicia apenas o Next.js |
| `npm run dev:ws` | Inicia apenas o servidor WebSocket |
| `npm run build` | Gera build standalone e prepara arquivos de distribuicao |
| `npm start` | Executa o build standalone |
| `npm run start:local` | Executa Next.js production e WebSocket local |
| `npm run lint` | Roda validacao de lint |

## Decisoes tecnicas

- **WebSocket como canal principal:** as rotas REST de pedidos foram mantidas desativadas para centralizar a sincronizacao em tempo real.
- **Estado global com Zustand:** facilita atualizar pedidos, setores, status e pilha de desfazer sem excesso de boilerplate.
- **Build standalone:** simplifica a distribuicao do app junto com o servidor WebSocket.
- **Interface orientada a operacao:** foco em leitura rapida, botoes diretos, status visiveis e comportamento adequado para tela de cozinha.
- **Responsividade por densidade:** o painel ajusta tamanho dos cards e espacamentos conforme largura da tela e modo fullscreen.

## Aprendizados e evolucao

Este projeto mostra minha capacidade de partir de uma base gerada por IA e transformar o resultado em uma aplicacao mais alinhada a um fluxo real de negocio. Entre as evolucoes feitas estao a comunicacao via WebSocket, regras de status, controles de setor, ajustes de layout, configuracoes persistidas, empacotamento standalone e refinamentos para uso em tela operacional.

Ainda sigo evoluindo o projeto conforme surgem novas necessidades, melhorias de estabilidade e ajustes de experiencia para uso real.

## Creditos

- Protótipo inicial/interface base: [v0 da Vercel](https://v0.dev/)
- Desenvolvimento, adaptacoes, regras de negocio, integracao em tempo real, manutencao e evolucao: autor do projeto

