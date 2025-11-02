// ================================
// PADARIA - CONTROLE DE CAIXA v5
// ================================

let editId = null;
let editRow = null;

// === Seletores principais ===
const form = document.getElementById("entryForm");
const tableBody = document.querySelector("#tableEntries tbody");
const msg = document.getElementById("msg");
const cards = document.getElementById("cards");
const chartCanvas = document.getElementById("chartMain");
const navEntries = document.getElementById("navEntries");
const navReports = document.getElementById("navReports");
const viewEntries = document.getElementById("viewEntries");
const viewReports = document.getElementById("viewReports");
const reportType = document.getElementById("reportType");

// === Campos do formulário ===
const fieldData = document.getElementById("field_data");
const fieldTipo = document.getElementById("field_tipo");
const fieldForma = document.getElementById("field_forma");
const fieldValor = document.getElementById("field_valor");
const fieldDescricao = document.getElementById("field_descricao");

// === Botões ===
const saveBtn = document.getElementById("saveBtn");
const clearBtn = document.getElementById("clearBtn");
const btnExport = document.getElementById("btnExport");
const btnReset = document.getElementById("btnReset");
const btnImport = document.getElementById("btnImport");
const fileImport = document.getElementById("fileImport");

let chart;

// ================================
// FUNÇÕES DE DADOS
// ================================

function getData() {
  return JSON.parse(localStorage.getItem("lancamentos") || "[]");
}

function saveData(data) {
  localStorage.setItem("lancamentos", JSON.stringify(data));
}

function showMsg(text) {
  msg.textContent = text;
  msg.classList.remove("hidden");
  setTimeout(() => msg.classList.add("hidden"), 2000);
}

// Converte data ISO para dd-mm-aaaa
function formatDateBR(dataISO) {
  if (!dataISO) return "";
  const [yyyy, mm, dd] = dataISO.split("-");
  return `${dd}-${mm}-${yyyy}`;
}

// Converte data dd-mm-aaaa para ISO yyyy-mm-dd
function formatDateISO(dataBR) {
  if (!dataBR) return "";
  const [dd, mm, yyyy] = dataBR.split("-");
  return `${yyyy}-${mm}-${dd}`;
}

// ================================
// CRUD - CADASTRO, EDIÇÃO E LISTAGEM
// ================================

function addOrUpdateEntry() {
  const dataISO = fieldData.value; 
  const tipo = fieldTipo.value;
  const forma = fieldForma.value;
  const valor = parseFloat(fieldValor.value || 0);
  const descricao = fieldDescricao.value.trim();

  if (!dataISO || !valor) {
    alert("Por favor, preencha a data e o valor.");
    return;
  }

  const dados = getData();

  if (editId) {
    const index = dados.findIndex(d => d.id === editId);
    if (index !== -1) {
      dados[index] = { id: editId, data: dataISO, tipo, forma, valor, descricao };
      saveData(dados);
      showMsg("✏️ Lançamento atualizado!");
    }
    editId = null;
    if (editRow) editRow.classList.remove("editing");
    editRow = null;
    saveBtn.textContent = "Salvar";
  } else {
    const entrada = { id: Date.now(), data: dataISO, tipo, forma, valor, descricao };
    dados.push(entrada);
    saveData(dados);
    showMsg("✔️ Salvo com sucesso!");
  }

  form.reset();
  renderTudo();
}

function editEntry(id, row) {
  const item = getData().find(d => d.id === id);
  if (!item) return;

  if (editRow) editRow.classList.remove("editing");

  fieldData.value = item.data;
  fieldTipo.value = item.tipo;
  fieldForma.value = item.forma;
  fieldValor.value = item.valor;
  fieldDescricao.value = item.descricao;

  editId = id;
  editRow = row;
  row.classList.add("editing");
  saveBtn.textContent = "Atualizar";
}

function deleteEntry(id) {
  if (!confirm("Excluir este lançamento?")) return;
  const dados = getData().filter(d => d.id !== id);
  saveData(dados);
  renderTudo();
}

function renderTable() {
  const dados = getData().sort((a, b) => new Date(a.data) - new Date(b.data));
  tableBody.innerHTML = "";

  for (const item of dados) {
    const tr = document.createElement("tr");
    tr.className = "border-b hover:bg-gray-50";

    tr.innerHTML = `
      <td class="p-2">${formatDateBR(item.data)}</td>
      <td class="p-2">${item.tipo}</td>
      <td class="p-2">${item.forma}</td>
      <td class="p-2 text-right">${item.valor.toFixed(2)}</td>
      <td class="p-2">${item.descricao || ""}</td>
      <td class="p-2 text-center">
        <button class="edit-btn hover:underline mr-1">✏️</button>
        <button class="delete-btn hover:underline">🗑️</button>
      </td>
    `;

    tr.querySelector(".edit-btn").addEventListener("click", () => editEntry(item.id, tr));
    tr.querySelector(".delete-btn").addEventListener("click", () => deleteEntry(item.id));

    tableBody.appendChild(tr);
  }
}

// ================================
// DASHBOARD - CARDS E GRÁFICO
// ================================

function renderCards() {
  const dados = getData();
  const receitas = dados.filter(d => d.tipo === "Receita").reduce((s, d) => s + d.valor, 0);
  const despesas = dados.filter(d => d.tipo === "Despesa").reduce((s, d) => s + d.valor, 0);
  const saldo = receitas - despesas;
  const pix = dados.filter(d => d.forma === "PIX").reduce((s, d) => s + d.valor, 0);

  const infos = [
    { titulo: "Receitas", valor: receitas, cor: "text-green-600" },
    { titulo: "Despesas", valor: despesas, cor: "text-red-600" },
    { titulo: "Saldo", valor: saldo, cor: saldo >= 0 ? "text-blue-600" : "text-red-600" },
    { titulo: "PIX", valor: pix, cor: "text-purple-600" },
  ];

  cards.innerHTML = infos
    .map(
      i => `
      <div class="bg-white rounded shadow p-4">
        <h4 class="text-sm text-gray-500">${i.titulo}</h4>
        <p class="text-2xl font-bold ${i.cor}">R$ ${i.valor.toFixed(2)}</p>
      </div>
    `
    )
    .join("");
}

function renderChart(tipo = "diario") {
  const dados = getData();
  let labels = [];
  let receitas = [];
  let despesas = [];

  if (!dados.length) {
    if (chart) chart.destroy();
    return;
  }

  if (tipo === "diario") {
    const diasISO = [...new Set(dados.map(d => d.data))].sort();
    labels = diasISO.map(d => formatDateBR(d));
    receitas = diasISO.map(d => dados.filter(x => x.data === d && x.tipo === "Receita").reduce((s, y) => s + y.valor, 0));
    despesas = diasISO.map(d => dados.filter(x => x.data === d && x.tipo === "Despesa").reduce((s, y) => s + y.valor, 0));
  } else if (tipo === "mensal") {
    const meses = {};
    for (const d of dados) {
      const m = d.data.slice(0,7); // yyyy-mm
      if (!meses[m]) meses[m] = { receita: 0, despesa: 0 };
      meses[m][d.tipo.toLowerCase()] += d.valor;
    }
    labels = Object.keys(meses).sort();
    receitas = labels.map(l => meses[l].receita);
    despesas = labels.map(l => meses[l].despesa);
  } else if (tipo === "anual") {
    const anos = {};
    for (const d of dados) {
      const y = d.data.slice(0,4); // yyyy
      if (!anos[y]) anos[y] = { receita: 0, despesa: 0 };
      anos[y][d.tipo.toLowerCase()] += d.valor;
    }
    labels = Object.keys(anos).sort();
    receitas = labels.map(l => anos[l].receita);
    despesas = labels.map(l => anos[l].despesa);
  }

  if (chart) chart.destroy();

  chart = new Chart(chartCanvas, {
    type: "bar",
    data: {
      labels,
      datasets: [
        { label: "Receitas", data: receitas, backgroundColor: "rgba(34,197,94,0.6)" },
        { label: "Despesas", data: despesas, backgroundColor: "rgba(239,68,68,0.6)" },
      ],
    },
    options: { responsive: true, plugins: { legend: { position: "bottom" } } },
  });
}

// Atualiza gráfico ao mudar o tipo de relatório
reportType.addEventListener("change", () => renderChart(reportType.value));

// ================================
// EXPORTAR / IMPORTAR CSV
// ================================

btnExport.addEventListener("click", () => {
  const dados = getData();
  if (!dados.length) return alert("Nenhum dado para exportar.");

  const header = "Data,Tipo,Forma,Valor,Descrição\n";
  const linhas = dados.map(d => `${formatDateBR(d.data)},${d.tipo},${d.forma},${d.valor},${d.descricao || ""}`).join("\n");

  const blob = new Blob([header + linhas], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "lancamentos.csv";
  a.click();
  URL.revokeObjectURL(url);
});

btnImport.addEventListener("click", () => fileImport.click());
fileImport.addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = event => {
    const text = event.target.result;
    const linhas = text.split("\n").slice(1);
    const novos = [];

    for (let linha of linhas) {
      if (!linha.trim()) continue;
      const [dataBR, tipo, forma, valor, descricao] = linha.split(",");
      if (!dataBR || !valor) continue;

      const dataISO = formatDateISO(dataBR.trim()); // converte para ISO

      novos.push({
        id: Date.now() + Math.random(),
        data: dataISO,
        tipo: tipo?.trim() || "Receita",
        forma: forma?.trim() || "Dinheiro",
        valor: parseFloat(valor),
        descricao: descricao?.trim() || ""
      });
    }

    const atual = getData();
    saveData([...atual, ...novos]);
    renderTudo();
    showMsg("📥 Dados importados com sucesso!");
  };
  reader.readAsText(file);
});

// ================================
// RESETAR
// ================================

btnReset.addEventListener("click", () => {
  if (confirm("Apagar todos os lançamentos?")) {
    localStorage.removeItem("lancamentos");
    editId = null;
    if (editRow) editRow.classList.remove("editing");
    editRow = null;
    renderTudo();
  }
});

// ================================
// NAVEGAÇÃO
// ================================

navEntries.addEventListener("click", () => {
  viewEntries.classList.remove("hidden");
  viewReports.classList.add("hidden");
});

navReports.addEventListener("click", () => {
  viewEntries.classList.add("hidden");
  viewReports.classList.remove("hidden");
  renderChart(reportType.value); // renderiza de acordo com a seleção atual
});

// ================================
// BOTÕES DO FORMULÁRIO
// ================================

saveBtn.addEventListener("click", addOrUpdateEntry);
clearBtn.addEventListener("click", () => {
  form.reset();
  if (editRow) editRow.classList.remove("editing");
  editId = null;
  editRow = null;
  saveBtn.textContent = "Salvar";
});

// ================================
// RENDERIZAÇÃO GERAL
// ================================

function renderTudo() {
  renderTable();
  renderCards();
  renderChart(reportType.value);
}

renderTudo();
