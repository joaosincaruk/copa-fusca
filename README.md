# Copa Fusca Registro

Corrida de Fusca no Kartódromo de Registro-SP, para Windows. Você larga em último contra até nove rivais, ou treina sozinho.

## Jogar

**No navegador, sem baixar nada:** <https://joaosincaruk.github.io/copa-fusca/> (no computador, com teclado ou controle).

**No Windows, com o jogo baixado:**

1. **[Baixe o jogo](https://github.com/joaosincaruk/copa-fusca/raw/main/CopaFuscaRegistro.exe)** (100 MB). É o arquivo `CopaFuscaRegistro.exe` deste repositório.
2. Dê dois cliques nele. Não precisa instalar nada. A primeira abertura demora um pouco mais, porque o arquivo se descompacta sozinho.
3. Se o Windows mostrar "O Windows protegeu o computador", clique em **Mais informações** e depois em **Executar assim mesmo**. O aviso aparece porque o executável não tem assinatura digital paga.

Também dá para baixar o repositório inteiro em **Code > Download ZIP**, extrair e abrir o `CopaFuscaRegistro.exe` da pasta.

Requisitos: Windows 10 ou 11 de 64 bits e uma placa de vídeo com WebGL 2 (praticamente qualquer uma dos últimos dez anos). Se ficar lento, use **Gráficos: Baixo**.

## Fim de corrida

Quem ganha sobe no pódio, com troféu, confete e os outros Fuscas no escuro. Quem chega do 2º lugar para baixo vai parar no ferro-velho, na chuva, e ouve o que merece.

## Controles

| Tecla | Ação |
| --- | --- |
| Setas ou WASD | acelerar, frear, ré, virar |
| Espaço | freio de mão |
| C | trocar câmera (perto, longe, cabine, capô, TV) |
| B | olhar para trás |
| R | voltar para a pista |
| Q / E | reduzir / subir marcha no câmbio manual |
| M | liga e desliga o som, inclusive a música do menu |
| F11 | tela cheia |
| Esc | pausa |

Controle de Xbox ou compatível: RT acelera, LT freia, A freio de mão, LB/RB marchas, Y câmera, B volta à pista.

## A pista

- **Completo**: 1.281 m, passando pelo miolo.
- **Anel externo**: 635 m, só a parte de fora.

O contorno do asfalto, as ilhas de grama, as zebras e os pneus foram desenhados por cima da foto aérea do kartódromo, alinhada com uma imagem de satélite (erro de cerca de 1 m). O comprimento foi medido no desenho; não é um número oficial. Boxes, pátio, mata, palmeiras, postes e a BR-116 ao fundo seguem as fotos do lugar. Alturas de prédios, texturas e o que as fotos não mostram são aproximações.

Os mastros com as bandeiras do Brasil, de São Paulo e de Registro ficam no gramado entre a reta e os boxes.

## Mexer no código

Precisa de Node.js 22 ou mais novo.

```bash
npm install
```

```bash
npm start
```

```bash
npm run dist
```

`npm start` abre o jogo; `npm run dist` gera o executável e o zip em `dist/`. Para atualizar o jogo que as pessoas baixam, copie `dist/CopaFuscaRegistro.exe` para a raiz do repositório.

| Pasta | O que tem |
| --- | --- |
| `src/game.js` | menu, corrida, câmeras, placar |
| `src/physics.js` | física do Fusca |
| `src/ai.js` | pilotos do computador |
| `src/track.js`, `src/world.js` | pista e cenário |
| `src/car.js` | carro, pinturas, lista de rivais (`GRID`) |
| `src/audio.js` | motor boxer e sons, todos sintetizados |
| `src/music.js` | músicas de abertura, vitória e derrota (`public/assets/intro.mp3`, `vitoria.mp3`, `derrota.mp3`) |
| `src/finale.js` | cenas finais (pódio e ferro-velho) e as frases de cada resultado |
| `public/assets/` | pista medida, modelos e bandeiras |
| `tools/` | geração da pista, conversão do mod, testes e empacotamento |

Os scripts `tools/dff_parse.py`, `txd_extract.py`, `car_groups.py` e `make_glb.mjs` só servem para converter de novo o mod original, que não está no repositório.

Para publicar uma versão, crie uma Release no GitHub com uma tag nova, como `v1.0.1`. O fluxo em `.github/workflows/release.yml` gera o executável no Windows, confere se o jogo abre e anexa os arquivos à Release em alguns minutos.

## Créditos e direitos

Veja [`public/CREDITOS.txt`](public/CREDITOS.txt). O modelo do Fusca é um mod de GTA San Andreas feito por **LZK / LZK's Workshop**, e a licença dele não autoriza claramente a redistribuição. Os direitos do modelo continuam sendo do autor. Se você é o autor e quer ajustar o crédito ou retirar o modelo, abra uma issue.
