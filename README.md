# 🗿🌍 GAIA MONOLITH v0.8 — Reinos, Vilarejos & Expansão

Simulador de Deus e Civilizações 2D/2.5D **100% offline**, leve e direto em **HTML5 Canvas + JavaScript puro** (zero dependências externas — pronto para rodar localmente ou via **GitHub Pages**).

🎮 **Jogue agora:** https://liltheus.github.io/gaia-monolith/

---

## 🛤️ Trajeto e Evolução do Projeto

O GAIA MONOLITH nasceu como um simulador de deus em português, estilo WorldBox, rodando 100% offline num único HTML de 564 KB e 11.661 linhas: 18 raças, 80 DNAs, 10 bênçãos divinas, 8 estilos de planeta, 12 eras tecnológicas, 7 eras cósmicas e modo 3D Walk em primeira pessoa. Um mundo inteiro cabendo num arquivo só, sem servidor, conta ou internet.

### v5.0 → v5.1: correção profunda e balanceamento

A primeira grande revisão atacou bugs e balanceamento juntos:

- O save que sempre falhava, com cerca de 12 MB contra a cota de 5 MB do navegador, foi comprimido com RLE/Base64 e caiu para cerca de 2,8 MB.
- IDs que duplicavam depois do load, população cortada em 800 no save apesar do teto de 4.500 e salto de 100 anos que simulava só parte do tempo foram corrigidos e testados (24/24 no harness de save).
- O balanceamento ganhou teto de 6 traits, rendimento decrescente, humanos com traços próprios, bênçãos com limite real de 3, tribulação com risco de verdade e a moeda divina **Fé**, para o poder de deus deixar de ser infinito e gratuito.
- Um teste de **100 anos simulados** (3.600 ticks) acompanhou uma governante draconiana que viveu 173 anos, teve 33 filhos e 404 descendentes, e revelou ajustes finos de envelhecimento, parentesco e cultivo. É assim que o projeto evolui: rodando séculos e aprendendo com o que quebra.

### v0.8: Reinos, Vilarejos & Expansão

A versão oficial atual virou aplicativo desktop offline, com saves portáteis, e ganhou uma camada nova de civilização: só no dia do salto para a v0.8 foram **+774 linhas de gameplay**, com **vilarejos** fundados perto da cidade-mãe, **migração** entre nações, **expansão territorial** e a **Crônica Viva focável** — clicou no evento, a câmera voa até ele.

### E o irmão 3D

Em paralelo nasceu o **GAIA v0.1 3D em Godot**, com cerca de 5.589 linhas de GDScript, terreno 240×240, simulação de até 2.000 entidades, cidades evoluindo por 9 ou mais eras, modelos procedurais por raça e câmera orbital. A ordem dos próximos passos foi decidida em debate entre duas IAs, com o autor moderando: fechar o polimento da v0.8, congelá-la como lista de paridade e só então a v0.2 3D, começando por Vilarejos, Migração e Expansão.

### Publicado

Agora a v0.8 está pública neste repositório e jogável no GitHub Pages. A evolução, em uma frase: saiu de um HTML gigante e ambicioso, passou por correção profunda de save e balanceamento, ganhou simulação de séculos testada, virou aplicativo com vilarejos e migração, gerou um irmão 3D e chegou à vitrine. Cada etapa atacou o gargalo certo: primeiro funcionar, depois equilibrar, depois expandir, depois publicar.

---

## ✨ Principais Recursos (v0.8)

- **🌎 Super-planeta `620×372` tiles (230.640 células):**
  - 9 estilos de geografia (*Terra Real*, *🎲 Aleatório*, *Cultivo Imortal*, *Mosaico*, *Pangeia*, *Arquipélago*, *Gêmeos*, *Atol Anel* e *Flatland*).
  - **30 biomas**, texturas procedurais no terreno com hillshade direcional, rios, oceanos com espuma costeira e **7 camadas de visualização** (*Biomas*, *Nações*, *Clima*, *Ecologia*, *Poluição*, *Recursos* e *DNA*).
- **🧝 18 Raças Sencientes & 54 Sub-Raças + 8 Faunas:**
  - Sprites pixel-art exclusivos por raça e sub-raça no mapa e **retrato HD em pixel-art** no Inspetor.
  - Suporte completo a **Raças Mistas (Híbridos)** e **Transmigrados (Isekai)**.
- **🧬 80 Traços Genéticos em 5 Raridades + 10 Bênçãos Divinas:**
  - Separados em *Comum*, *Raro*, *Lendário*, *Mítico* e *Único*, com mutações e despertar de talentos durante a vida.
- **🏡 Vilarejos, Expansão Territorial & Migração:**
  - Cidades fundam pequenos **vilarejos** com roças e trilhas ligadas à capital; vilarejos prósperos crescem e viram novas cidades.
  - Reinos expandem suas fronteiras até 28 tiles e conquistam territórios em guerra.
  - Cidadãos adultos migram entre nações gerando sociedades multiculturais.
- **⛵ Embarcações & Veículos Terrestres por Era:**
  - Canoas pesqueiras, caravelas/galeões, cargueiros, barcos de migrantes e iates neon hidrofoil com esteira na água.
  - Carroças, carruagens, carros/caminhões com faróis e hovercars neon circulando entre cidades e vilarejos.
- **⚔️ 12 Eras Tecnológicas & Animações de Guerra:**
  - Evolução balanceada (*Tribal* → *Transcendente*) com arquitetura própria por Era, Bolsa de Valores, Conselho Mundial e destinos épicos (*Colapso*, *Ascensão* e *Êxodo Estelar*).
  - Cortes de espada, faíscas, explosões e marcadores `⚔️` pulsantes durante combates.
- **🧠 Rede Neural (16 Neurônios), Cultivo de Qi & Viagem Temporal:**
  - Grafo neural ao vivo com pensamentos + subpensamentos e genealogia completa.
  - 9 Reinos de Cultivo de Qi, Tribulação Celestial e âncoras da Máquina do Tempo.
  - **Crônica Viva** com **`👤 Acessar`** para saltar direto pro personagem que despertou, rompeu de reino ou transmigrou!
- **🕹️ Modo 3D Walk em 1ª Pessoa:**
  - Desça no planeta para andar, voar (`F`) e conversar/treinar/coroar NPCs (`E`).

---

## 🎮 Controles Rápidos

| Tecla / Ação | Função |
|---|---|
| **Arrastar (Botão Direito / Meio)** ou `WASD` / Setas | Mover o mapa |
| **Scroll do Mouse** | Zoom suave |
| **Espaço** | Pausar / Retomar |
| `1` `2` `3` `4` `5` | Velocidades `½x`, `1x`, `2x`, `5x`, `10x` |
| `F` | Seguir unidade selecionada (2D) ou Voar (3D Walk) |
| `E` | Falar com NPC próximo (3D Walk) |
| `ESC` | Voltar da visão 3D para o mapa 2D |

---

## 🚀 Como Jogar

- **Online:** https://liltheus.github.io/gaia-monolith/
- **Offline:** baixe o repositório e abra o `index.html` no navegador. Sem instalação, sem conta, sem internet.

---

## 📄 Licença

Distribuído sob a licença **MIT** — veja [LICENSE](LICENSE).
