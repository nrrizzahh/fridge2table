let currentUser = sessionStorage.getItem("fridge2table_user") || "";
let state = {
    ingredients: [],
    budgetLimit: 0,
    expenses: []
};

document.addEventListener("DOMContentLoaded", () => {
    setupEnterKeyEvents();
    setupUiButtons();

    if (currentUser) {
        hideLogin();
        loadDataFromServer();
    }
});

function setupEnterKeyEvents() {
    ["loginUsername", "loginPassword"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("keydown", e => { if (e.key === "Enter") login(); });
    });

    ["ingredientInput", "quantityInput"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("keydown", e => { if (e.key === "Enter") addIngredient(); });
    });

    ["expenseTitleInput", "expenseAmountInput"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("keydown", e => { if (e.key === "Enter") addExpense(); });
    });

    const limitInput = document.getElementById("budgetLimitInput");
    if (limitInput) limitInput.addEventListener("keydown", e => { if (e.key === "Enter") setBudgetLimit(); });

    const prefInput = document.getElementById("preferenceInput");
    if (prefInput) prefInput.addEventListener("keydown", e => { if (e.key === "Enter") generateRecipe(); });
}

function setupUiButtons() {
    const navItems = document.querySelectorAll(".nav-item");
    navItems.forEach(item => {
        item.addEventListener("click", () => {
            navItems.forEach(nav => nav.classList.remove("active"));
            item.classList.add("active");
        });
    });

    const bellBtn = document.querySelector(".bell-btn");
    if (bellBtn) {
        bellBtn.addEventListener("click", () => {
            const spent = state.expenses.reduce((sum, exp) => sum + Number(exp.amount), 0);
            const remaining = state.budgetLimit - spent;
            alert(
                `[Fridge2Table 현황 - ${currentUser}]\n` +
                `• 냉장고 재료: ${state.ingredients.length}개\n` +
                `• 남은 예산: ${formatWon(remaining)}`
            );
        });
    }
}

// Login & Logout
async function login() {
    const username = document.getElementById("loginUsername").value.trim();
    const password = document.getElementById("loginPassword").value.trim();
    const errorEl = document.getElementById("loginError");
    errorEl.textContent = "";

    try {
        const res = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();

        if (!res.ok) {
            errorEl.textContent = data.error || "로그인 실패";
            return;
        }

        currentUser = data.username;
        sessionStorage.setItem("fridge2table_user", currentUser);
        hideLogin();
        await loadDataFromServer();
    } catch {
        errorEl.textContent = "서버와 연결할 수 없습니다.";
    }
}

async function signup() {
    const username = document.getElementById("loginUsername").value.trim();
    const password = document.getElementById("loginPassword").value.trim();
    const errorEl = document.getElementById("loginError");
    errorEl.textContent = "";

    try {
        const res = await fetch("/api/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();

        if (!res.ok) {
            errorEl.textContent = data.error || "회원가입 실패";
            return;
        }

        currentUser = data.username;
        sessionStorage.setItem("fridge2table_user", currentUser);
        hideLogin();
        await loadDataFromServer();
    } catch {
        errorEl.textContent = "서버와 연결할 수 없습니다.";
    }
}

function logout() {
    currentUser = "";
    sessionStorage.removeItem("fridge2table_user");
    document.getElementById("loginPassword").value = "";
    document.getElementById("loginOverlay").classList.remove("hidden");
}

function hideLogin() {
    document.getElementById("loginOverlay").classList.add("hidden");
    document.getElementById("currentUserBadge").textContent = `${currentUser}님`;
}

// Load initial/current data from Express server
async function loadDataFromServer() {
    const res = await fetch(`/api/data?user=${encodeURIComponent(currentUser)}`);
    if (!res.ok) {
        logout();
        return;
    }
    state = await res.json();
    renderIngredients();
    renderBudget();
}

// Fridge inventory
async function addIngredient() {
    const nameInput = document.getElementById("ingredientInput");
    const qtyInput = document.getElementById("quantityInput");
    const name = nameInput.value.trim();
    const quantity = qtyInput.value.trim();

    if (!name) {
        alert("재료 이름을 입력해주세요.");
        nameInput.focus();
        return;
    }

    const res = await fetch("/api/ingredients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user: currentUser, name, quantity })
    });
    state.ingredients = await res.json();
    renderIngredients();

    nameInput.value = "";
    qtyInput.value = "";
    nameInput.focus();
}

async function deleteIngredient(id) {
    const res = await fetch(`/api/ingredients/${id}?user=${encodeURIComponent(currentUser)}`, {
        method: "DELETE"
    });
    state.ingredients = await res.json();
    renderIngredients();
}

function renderIngredients() {
    const list = document.getElementById("ingredientList");
    list.innerHTML = "";

    if (state.ingredients.length === 0) {
        list.innerHTML = `<li class="empty-msg">냉장고가 비어 있습니다. 위에서 재료를 추가해 주세요!</li>`;
        return;
    }

    state.ingredients.forEach(item => {
        const li = document.createElement("li");
        const info = document.createElement("div");
        info.innerHTML = `<strong>🥗 ${escapeHtml(item.name)}</strong><span class="item-sub">(${escapeHtml(item.quantity)})</span>`;

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "delete-btn";
        delBtn.textContent = "삭제";
        delBtn.onclick = () => deleteIngredient(item.id);

        li.appendChild(info);
        li.appendChild(delBtn);
        list.appendChild(li);
    });
}

// Budget tracker & chart
async function setBudgetLimit() {
    const input = document.getElementById("budgetLimitInput");
    const limit = Number(input.value);

    if (input.value.trim() === "" || isNaN(limit) || limit < 0) {
        alert("올바른 예산을 입력해주세요.");
        input.focus();
        return;
    }

    const res = await fetch("/api/budget", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user: currentUser, limit })
    });
    const data = await res.json();
    state.budgetLimit = data.budgetLimit;
    input.value = "";
    renderBudget();
}

async function addExpense() {
    const titleInput = document.getElementById("expenseTitleInput");
    const amountInput = document.getElementById("expenseAmountInput");
    const title = titleInput.value.trim();
    const amount = Number(amountInput.value);

    if (!title) {
        alert("지출 내역을 입력해주세요.");
        titleInput.focus();
        return;
    }
    if (!amount || amount <= 0) {
        alert("0보다 큰 금액을 입력해주세요.");
        amountInput.focus();
        return;
    }

    const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user: currentUser, title, amount })
    });
    state.expenses = await res.json();
    renderBudget();

    titleInput.value = "";
    amountInput.value = "";
    titleInput.focus();
}

async function deleteExpense(id) {
    const res = await fetch(`/api/expenses/${id}?user=${encodeURIComponent(currentUser)}`, {
        method: "DELETE"
    });
    state.expenses = await res.json();
    renderBudget();
}

function updateSpendingTrend(expenses) {
    const areaPath = document.querySelector(".trend-svg path:nth-of-type(1)");
    const linePath = document.querySelector(".trend-svg path:nth-of-type(2)");
    if (!areaPath || !linePath) return;

    if (expenses.length === 0) {
        linePath.setAttribute("d", "M0,58 L300,58");
        areaPath.setAttribute("d", "M0,58 L300,58 L300,65 L0,65 Z");
        return;
    }

    const amounts = expenses.map(exp => Number(exp.amount));
    const maxAmount = Math.max(...amounts, 1);

    const points = amounts.map((amt, index) => {
        const x = amounts.length === 1 ? 300 : Math.round((index / (amounts.length - 1)) * 300);
        const y = Math.round(56 - (amt / maxAmount) * 44);
        return `${x},${y}`;
    });

    const lineD = amounts.length === 1 ? `M0,58 L${points[0]}` : `M${points.join(" L")}`;
    linePath.setAttribute("d", lineD);
    areaPath.setAttribute("d", `${lineD} L300,65 L0,65 Z`);
}

function renderBudget() {
    const limit = state.budgetLimit;
    const expenses = state.expenses;
    const spent = expenses.reduce((sum, item) => sum + Number(item.amount), 0);
    const remaining = limit - spent;

    document.getElementById("budgetRatioText").textContent = `${formatWon(spent)} / ${formatWon(limit)}`;

    const remainingEl = document.getElementById("remainingBudgetText");
    remainingEl.textContent = formatWon(remaining);
    remainingEl.style.color = remaining < 0 ? "#c62828" : "#2d3730";

    const donut = document.getElementById("budgetDonut");
    const percentText = document.getElementById("budgetPercentText");

    if (limit > 0) {
        const rawPercent = Math.round((spent / limit) * 100);
        const clampedPercent = Math.min(100, Math.max(0, rawPercent));
        const ringColor = spent > limit ? "#d9534f" : "#85a58b";
        percentText.textContent = `${rawPercent}%`;
        donut.style.background = `conic-gradient(${ringColor} 0% ${clampedPercent}%, #dce5de ${clampedPercent}% 100%)`;
    } else {
        percentText.textContent = "0%";
        donut.style.background = "conic-gradient(#85a58b 0% 0%, #dce5de 0% 100%)";
    }

    updateSpendingTrend(expenses);

    const list = document.getElementById("expenseList");
    list.innerHTML = "";

    if (expenses.length === 0) {
        list.innerHTML = `<li class="empty-msg">기록된 지출 내역이 없습니다.</li>`;
        return;
    }

    expenses.forEach(exp => {
        const li = document.createElement("li");
        const info = document.createElement("div");
        info.innerHTML = `<strong>💳 ${escapeHtml(exp.title)}</strong><span class="item-sub">${formatWon(exp.amount)}</span>`;

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "delete-btn";
        delBtn.textContent = "삭제";
        delBtn.onclick = () => deleteExpense(exp.id);

        li.appendChild(info);
        li.appendChild(delBtn);
        list.appendChild(li);
    });
}

// AI recipe generator (via Express server)
async function generateRecipe() {
    const preference = document.getElementById("preferenceInput").value.trim();
    const resultBox = document.getElementById("recipeResult");
    const btn = document.getElementById("recipeBtn");

    if (state.ingredients.length === 0) {
        resultBox.textContent = "먼저 왼쪽 냉장고에 재료를 1개 이상 추가해 주세요.";
        return;
    }

    btn.disabled = true;
    btn.textContent = "생성 중...";
    resultBox.textContent = "AI가 레시피를 생성하고 있습니다...";

    try {
        const res = await fetch("/api/recipe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ user: currentUser, preference })
        });
        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.error || "요청에 실패했습니다.");
        }

        resultBox.textContent = data.recipe;
    } catch (error) {
        resultBox.textContent = `오류가 발생했습니다: ${error.message}`;
    } finally {
        btn.disabled = false;
        btn.textContent = "GENERATE RECIPE (AI 레시피 추천받기)";
    }
}

function formatWon(num) {
    return `₩${Number(num).toLocaleString("ko-KR")}`;
}

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}