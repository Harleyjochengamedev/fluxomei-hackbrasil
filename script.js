// ==========================================================
// FluxoMEI - Lógica Financeira e Gerador Pix EMV (Sem APIs)
// ==========================================================

const LIMITE_ANUAL_MEI = 81000.00;
const ALIQUOTA_RESERVA_DAS = 0.06; // 6% sugeridos para impostos e taxas

let transacoes = JSON.parse(localStorage.getItem("fluxomei_transacoes")) || [];
let cobrancas = JSON.parse(localStorage.getItem("fluxomei_cobrancas")) || [];

// Formatação de moeda BRL
function formatarMoeda(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function salvarDados() {
  localStorage.setItem("fluxomei_transacoes", JSON.stringify(transacoes));
  localStorage.setItem("fluxomei_cobrancas", JSON.stringify(cobrancas));
}

// ==========================================================
// 1. GERADOR DE PIX COPIA E COLA (PADRÃO OFICIAL BACEN EMV)
// ==========================================================
function limparTextoPix(texto) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .trim();
}

function formatarCampoEMV(id, valor) {
  const tamanho = String(valor.length).padStart(2, "0");
  return `${id}${tamanho}${valor}`;
}

function calcularCRC16(payload) {
  let crc = 0xFFFF;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
      } else {
        crc = (crc << 1) & 0xFFFF;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function gerarPayloadPix(chave, nome, cidade, valor) {
  const nomeLimpo = limparTextoPix(nome).substring(0, 25) || "RECEBEDOR";
  const cidadeLimpa = limparTextoPix(cidade).substring(0, 15) || "BRASIL";
  const valorFormatado = Number(valor).toFixed(2);

  const gui = formatarCampoEMV("00", "br.gov.bcb.pix");
  const chaveCampo = formatarCampoEMV("01", chave.trim());
  const merchantAccount = formatarCampoEMV("26", gui + chaveCampo);

  const payloadSemCRC =
    formatarCampoEMV("00", "01") +
    merchantAccount +
    formatarCampoEMV("52", "0000") +
    formatarCampoEMV("53", "986") +
    formatarCampoEMV("54", valorFormatado) +
    formatarCampoEMV("58", "BR") +
    formatarCampoEMV("59", nomeLimpo) +
    formatarCampoEMV("60", cidadeLimpa) +
    formatarCampoEMV("62", formatarCampoEMV("05", "***")) +
    "6304";

  const crc = calcularCRC16(payloadSemCRC);
  return payloadSemCRC + crc;
}

// ==========================================================
// 2. ATUALIZAÇÃO DO DASHBOARD, TETO MEI E TABELAS
// ==========================================================
function atualizarInterface() {
  let saldoPJ = 0;
  let saldoPF = 0;
  let faturamentoAnualPJ = 0;

  transacoes.forEach((t) => {
    const val = Number(t.valor);
    if (t.esfera === "pj") {
      if (t.tipo === "entrada") {
        saldoPJ += val;
        faturamentoAnualPJ += val;
      } else {
        saldoPJ -= val;
      }
    } else {
      saldoPF += t.tipo === "entrada" ? val : -val;
    }
  });

  const reservaDAS = faturamentoAnualPJ * ALIQUOTA_RESERVA_DAS;

  document.getElementById("saldo-pj").textContent = formatarMoeda(saldoPJ);
  document.getElementById("saldo-pf").textContent = formatarMoeda(saldoPF);
  document.getElementById("reserva-das").textContent = formatarMoeda(reservaDAS);

  // Atualizar Termômetro MEI
  const percentualMEI = Math.min((faturamentoAnualPJ / LIMITE_ANUAL_MEI) * 100, 100);
  const barra = document.getElementById("barra-mei");
  barra.style.width = `${percentualMEI.toFixed(1)}%`;
  barra.style.background = percentualMEI > 80 ? "#dc2626" : percentualMEI > 60 ? "#d97706" : "#0f766e";

  document.getElementById("texto-mei").textContent = `${percentualMEI.toFixed(1)}% utilizado`;
  document.getElementById("alerta-mei").textContent =
    `Faturamento PJ acumulado: ${formatarMoeda(faturamentoAnualPJ)} de ${formatarMoeda(LIMITE_ANUAL_MEI)}. ` +
    (percentualMEI > 80
      ? "Atenção: você está próximo do limite anual do MEI!"
      : "Dentro do limite seguro de faturamento.");

  renderizarExtrato();
  renderizarCobrancas();
}

function renderizarExtrato() {
  const filtro = document.getElementById("filtro-esfera").value;
  const tbody = document.getElementById("tabela-extrato");
  tbody.innerHTML = "";

  const filtradas = transacoes.filter((t) => filtro === "todos" || t.esfera === filtro);

  if (filtradas.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#64748b;">Nenhuma movimentação registrada.</td></tr>`;
    return;
  }

  filtradas.forEach((t) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${t.data}</td>
      <td>${t.desc}</td>
      <td><span class="${t.esfera === "pj" ? "tag-pj" : "tag-pf"}">${t.esfera.toUpperCase()}</span></td>
      <td>${t.categoria}</td>
      <td class="${t.tipo === "entrada" ? "val-entrada" : "val-saida"}">
        ${t.tipo === "entrada" ? "+" : "-"} ${formatarMoeda(Number(t.valor))}
      </td>
      <td>
        <button class="btn btn-secondary btn-sm" onclick="removerTransacao(${t.id})">Excluir</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function renderizarCobrancas() {
  const container = document.getElementById("lista-cobrancas");
  container.innerHTML = "";

  if (cobrancas.length === 0) {
    container.innerHTML = `<p class="helper-text">Nenhuma cobrança Pix gerada ainda.</p>`;
    return;
  }

  cobrancas.forEach((c) => {
    const div = document.createElement("div");
    div.className = "cobranca-item";
    div.innerHTML = `
      <div>
        <strong>${c.desc}</strong><br/>
        <small>${formatarMoeda(Number(c.valor))} • Status: <b>${c.pago ? "Pago" : "Aguardando"}</b></small>
      </div>
      <div>
        ${
          c.pago
            ? `<span class="badge">Recebido</span>`
            : `<button class="btn btn-primary btn-sm" onclick="confirmarPagamentoPix(${c.id})">Marcar Pago</button>`
        }
      </div>
    `;
    container.appendChild(div);
  });
}

// ==========================================================
// 3. EVENTOS E INTERAÇÕES DO USUÁRIO
// ==========================================================
document.getElementById("form-transacao").addEventListener("submit", (e) => {
  e.preventDefault();
  const nova = {
    id: Date.now(),
    data: new Date().toLocaleDateString("pt-BR"),
    desc: document.getElementById("desc").value,
    valor: parseFloat(document.getElementById("valor").value),
    tipo: document.getElementById("tipo").value,
    esfera: document.getElementById("esfera").value,
    categoria: document.getElementById("categoria").value
  };
  transacoes.unshift(nova);
  salvarDados();
  atualizarInterface();
  e.target.reset();
});

function removerTransacao(id) {
  transacoes = transacoes.filter((t) => t.id !== id);
  salvarDados();
  atualizarInterface();
}

document.getElementById("form-pix").addEventListener("submit", (e) => {
  e.preventDefault();
  const chave = document.getElementById("pix-chave").value;
  const valor = parseFloat(document.getElementById("pix-valor").value);
  const nome = document.getElementById("pix-nome").value;
  const cidade = document.getElementById("pix-cidade").value;
  const desc = document.getElementById("pix-desc").value;

  const codigoPix = gerarPayloadPix(chave, nome, cidade, valor);
  document.getElementById("pix-codigo").value = codigoPix;
  document.getElementById("pix-resultado").classList.remove("hidden");

  cobrancas.unshift({
    id: Date.now(),
    desc,
    valor,
    pago: false
  });
  salvarDados();
  renderizarCobrancas();
});

document.getElementById("btn-copiar-pix").addEventListener("click", () => {
  const textarea = document.getElementById("pix-codigo");
  textarea.select();
  navigator.clipboard.writeText(textarea.value);
  alert("Código Pix Copia e Cola copiado!");
});

function confirmarPagamentoPix(id) {
  const cobranca = cobrancas.find((c) => c.id === id);
  if (!cobranca || cobranca.pago) return;

  cobranca.pago = true;
  transacoes.unshift({
    id: Date.now(),
    data: new Date().toLocaleDateString("pt-BR"),
    desc: `Pix Recebido: ${cobranca.desc}`,
    valor: cobranca.valor,
    tipo: "entrada",
    esfera: "pj",
    categoria: "Serviços/Vendas"
  });

  salvarDados();
  atualizarInterface();
}

document.getElementById("form-meta").addEventListener("submit", (e) => {
  e.preventDefault();
  const nome = document.getElementById("meta-nome").value;
  const alvo = parseFloat(document.getElementById("meta-valor").value);
  const mensal = parseFloat(document.getElementById("meta-mensal").value);
  const meses = Math.ceil(alvo / mensal);

  document.getElementById("meta-resultado").innerHTML =
    `Para atingir <strong>${nome}</strong> (${formatarMoeda(alvo)}) poupando <strong>${formatarMoeda(mensal)}/mês</strong>, ` +
    `você levará aproximadamente <strong>${meses} ${meses === 1 ? "mês" : "meses"}</strong>.`;
});

document.getElementById("filtro-esfera").addEventListener("change", renderizarExtrato);

// Botão de Dados Demo (Essencial para avaliação rápida dos jurados)
document.getElementById("btn-demo").addEventListener("click", () => {
  transacoes = [
    { id: 1, data: "25/11/2026", desc: "Desenvolvimento Landing Page", valor: 3500.00, tipo: "entrada", esfera: "pj", categoria: "Serviços/Vendas" },
    { id: 2, data: "26/11/2026", desc: "Consultoria Sistema Web", valor: 4200.00, tipo: "entrada", esfera: "pj", categoria: "Serviços/Vendas" },
    { id: 3, data: "26/11/2026", desc: "Hospedagem e Domínio", valor: 120.00, tipo: "saida", esfera: "pj", categoria: "Equipamentos/Software" },
    { id: 4, data: "27/11/2026", desc: "Transferência Pró-labore", valor: 2500.00, tipo: "saida", esfera: "pj", categoria: "Pró-labore" },
    { id: 5, data: "27/11/2026", desc: "Recebimento Pró-labore", valor: 2500.00, tipo: "entrada", esfera: "pf", categoria: "Pró-labore" },
    { id: 6, data: "28/11/2026", desc: "Supermercado do Mês", valor: 680.00, tipo: "saida", esfera: "pf", categoria: "Alimentação/Casa" }
  ];
  cobrancas = [
    { id: 101, desc: "Manutenção Mensal - Loja Centro", valor: 650.00, pago: false }
  ];
  salvarDados();
  atualizarInterface();
});

// Exportar CSV
document.getElementById("btn-csv").addEventListener("click", () => {
  if (transacoes.length === 0) return alert("Não há dados para exportar.");
  const cabecalho = "Data,Descricao,Conta,Categoria,Tipo,Valor\n";
  const linhas = transacoes.map((t) => `${t.data},"${t.desc}",${t.esfera.toUpperCase()},${t.categoria},${t.tipo},${t.valor}`).join("\n");
  const blob = new Blob([cabecalho + linhas], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "relatorio_fluxomei.csv";
  link.click();
});

document.getElementById("btn-limpar").addEventListener("click", () => {
  if (confirm("Deseja apagar todos os dados salvos?")) {
    transacoes = [];
    cobrancas = [];
    salvarDados();
    atualizarInterface();
  }
});

// Inicializar
atualizarInterface();