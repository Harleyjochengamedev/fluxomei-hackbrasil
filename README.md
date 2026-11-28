# fluxomei-hackbrasil
# FluxoMEI 💸

**Gestão financeira híbrida (PF/PJ), termômetro do teto MEI e cobrança Pix sem burocracia.**

Projeto desenvolvido para a trilha **Pagamentos & Finanças** do **Hack Brasil 2026**.

![Licença MIT](https://img.shields.io/badge/Licen%C3%A7a-MIT-0f766e)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?logo=javascript&logoColor=black)
![Python](https://img.shields.io/badge/Python-3.x-3776AB?logo=python&logoColor=white)

---

## 🎯 O Problema

Milhões de microempreendedores individuais (MEIs) e trabalhadores autônomos no Brasil enfrentam três dores diárias na gestão do próprio dinheiro:
1. **Mistura patrimonial:** O dinheiro da empresa (PJ) e os gastos pessoais (PF) ficam na mesma conta, mascarando o lucro real do negócio.
2. **Risco de desenquadramento:** Sem acompanhamento claro do faturamento acumulado, muitos estouram o teto anual do MEI (**R$ 81.000,00**) sem planejamento tributário.
3. **Burocracia para cobrar:** Gerar cobranças Pix padronizadas e controlar quem já pagou costuma exigir contas PJ pagas ou integrações bancárias complexas.

---

## 💡 A Solução

O **FluxoMEI** é uma aplicação web leve, responsiva e livre de dependências externas que centraliza a rotina financeira do autônomo em uma única tela:

- **Separação Inteligente (PF vs. PJ):** Visão imediata do Caixa da Empresa, da Carteira Pessoal (pró-labore e despesas) e cálculo automático de **6% de reserva sugerida** para o pagamento do imposto mensal (DAS).
- **Termômetro do Limite Anual MEI:** Barra de progresso dinâmica que monitora o faturamento PJ em relação ao teto legal de R$ 81.000,00 e emite alertas preventivos ao atingir zonas de atenção.
- **Gerador de Pix Copia e Cola (Padrão BACEN EMV):** Implementação matemática pura do padrão **BR Code** do Banco Central do Brasil, incluindo sanitização de caracteres e cálculo de checksum **CRC16-CCITT**, gerando códigos Pix válidos em qualquer aplicativo bancário sem depender de APIs externas.
- **Controle de Cobranças Emitidas:** Cada Pix gerado cria um registro pendente; ao marcar como *"Pago"*, o valor é creditado automaticamente no Caixa PJ.
- **Planejador de Reserva de Emergência:** Calculadora linear de prazos para metas financeiras com base em aportes mensais.
- **Extrato Filtrável e Exportação CSV:** Histórico completo com filtro por esfera (PF, PJ ou Todos) e exportação em `.csv` compatível com Excel e Google Planilhas.

---

## 🛠️ Tecnologias Utilizadas

O projeto foi arquitetado com foco em simplicidade, desempenho e facilidade de auditoria/execução:

- **HTML5 Semântico:** Estrutura acessível e organizada.
- **CSS3 Moderno:** Layout responsivo com CSS Grid, Flexbox e variáveis nativas.
- **JavaScript (ES6+ Puro):** Regras de negócio, persistência local via `localStorage`, algoritmo EMV/CRC16 do Pix e exportação de arquivos Blob/CSV.
- **Python 3 (Biblioteca Padrão):** Servidor HTTP local (`http.server` e `socketserver`) sem necessidade de instalação de pacotes via `pip`.

---

## 📂 Estrutura do Projeto

```text
fluxomei-hackbrasil/
├── index.html      # Interface principal da aplicação
├── style.css       # Estilização e responsividade
├── script.js       # Lógica financeira, gerador Pix EMV e persistência
├── app.py          # Servidor local em Python (zero dependências)
├── LICENSE         # Licença MIT
└── README.md       # Documentação do projeto
