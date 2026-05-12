# Megamania Remake 🚀

Um remake moderno e fiel do clássico "Megamania" do Atari 2600, desenvolvido com foco em performance, portabilidade e estética retro-premium.

## 🕹️ Visão Geral

Este projeto é um jogo de tiro espacial (shmup) de tela fixa desenvolvido em **HTML5 Canvas** e **JavaScript puro (Vanilla)**. Ele foi projetado para oferecer uma experiência de jogo fluida tanto em computadores (Desktop) quanto em dispositivos móveis (Mobile).

### Funcionalidades
- **Gameplay Clássico:** Navegação horizontal e disparos verticais rápidos.
- **Sistema de Energia:** Gerenciamento de combustível que exige agilidade para completar as ondas.
- **Inimigos Dinâmicos:** 6 tipos de ondas (Hambúrgueres, Biscoitos, Ferros, etc.) com padrões de movimento zigue-zague.
- **Áudio Procedural:** Sons sintetizados via Web Audio API (sem arquivos externos).
- **Estética Retro-Premium:** Pixel art 8-bit com efeitos de brilho (glow), starfield dinâmico e scanlines.

## 🛠️ Tecnologias Utilizadas

- **Frontend:** HTML5, CSS3 (Vanilla), JavaScript (ES6+).
- **Engine:** Canvas 2D API.
- **Áudio:** Web Audio API.
- **Tooling:** [Vite](https://vitejs.dev/) para ambiente de desenvolvimento rápido.

## 🚀 Como Executar

### Pré-requisitos
- [Node.js](https://nodejs.org/) (versão 14 ou superior)

### Instalação
1. Clone o repositório:
   ```bash
   git clone https://github.com/fabiotoniati/megamania-remake-2602.git
   ```
2. Instale as dependências:
   ```bash
   npm install
   ```

### Execução
- Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
- Para gerar a versão de produção:
   ```bash
   npm run build
   ```

## 📱 Controles

- **Desktop:** Setas ou `A/D` para mover, `Espaço` para atirar.
- **Mobile:** Botões virtuais na tela para movimentação e disparo.

---
Desenvolvido por **Fabio Toniati** com auxílio de **Antigravity AI**.
