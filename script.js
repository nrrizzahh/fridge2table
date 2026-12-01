const STORAGE_KEYS = {
    ingredients: "fridge2table_ingredients",
    budgetLimit: "fridge2table_budget_limit",
    expenses: "fridge2table_expenses"
};

document.addEventListener("DOMContentLoaded", () => {
    renderIngredients();
    renderBudget();
    setupEnterKeyEvents();
    setupUiButtons();
});

function setupEnterKeyEvents() {
    ["ingredientInput", "quantityInput"].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener("keypress", e => {
                if (e.key === "Enter") addIngredient();
            });
        }
    });

    ["expenseTitleInput", "expenseAmountInput"].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener("keypress", e => {
                if (e.key === "Enter") addExpense();
            });
        }
    });

    const limitInput = document.getElementById("budgetLimitInput");
    if (limitInput) {
        limitInput.addEventListener("keypress", e => {
            if (e.key === "Enter") setBudgetLimit();
        });
    }

    const prefInput = document.getElementById("preferenceInput");
    if (prefInput) {
        prefInput.addEventListener("keypress", e => {
            if (e.key === "Enter") generateRecipe();
        });
    }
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
            const ingredientCount = getIngredients().length;
            const limit = getBudgetLimit();
            const spent = getExpenses().reduce((sum, exp) => sum + Number(exp.amount), 0);
            const remaining = limit - spent;

            alert(
                `[Fridge2Table 현황]\n` +
                `• 냉장고 재료: ${ingredientCount}개\n` +
                `• 남은 예산: ${formatWon(remaining)}`
            );
        });
    }

    const recipeMenu = document.querySelector("#recipeCard .menu-dots");
    if (recipeMenu) {
        recipeMenu.style.cursor = "pointer";
        recipeMenu.title = "API 키 재설정";
        recipeMenu.addEventListener("click", () => {
            if (confirm("저장된 Gemini API 키를 삭제하고 다시 입력할까요?")) {
                localStorage.removeItem("fridge2table_gemini_api_key");
                alert("API 키가 초기화되었습니다. 다음 레시피 생성 시 새 키를 입력해 주세요.");
            }
        });
    }
}

// fridge inventory
function getIngredients() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.ingredients)) || [];
}

function saveIngredients(items) {
    localStorage.setItem(STORAGE_KEYS.ingredients, JSON.stringify(items));
}

function addIngredient() {
    const nameInput = document.getElementById("ingredientInput");
    const qtyInput = document.getElementById("quantityInput");
    const name = nameInput.value.trim();
    const quantity = qtyInput.value.trim();

    if (!name) {
        alert("재료 이름을 입력해주세요.");
        nameInput.focus();
        return;
    }

    const items = getIngredients();
    items.push({
        id: Date.now() + Math.random(),
        name,
        quantity: quantity || "수량 없음"
    });

    saveIngredients(items);
    renderIngredients();

    nameInput.value = "";
    qtyInput.value = "";
    nameInput.focus();
}

function deleteIngredient(id) {
    const updated = getIngredients().filter(item => item.id !== id);
    saveIngredients(updated);
    renderIngredients();
}

function renderIngredients() {
    const list = document.getElementById("ingredientList");
    const items = getIngredients();
    list.innerHTML = "";

    if (items.length === 0) {
        list.innerHTML = `<li class="empty-msg">냉장고가 비어 있습니다. 위에서 재료를 추가해 주세요!</li>`;
        return;
    }

    items.forEach(item => {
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

// budget tracker and chart
function getBudgetLimit() {
    return Number(localStorage.getItem(STORAGE_KEYS.budgetLimit)) || 0;
}

function getExpenses() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.expenses)) || [];
}

function saveExpenses(expenses) {
    localStorage.setItem(STORAGE_KEYS.expenses, JSON.stringify(expenses));
}

function setBudgetLimit() {
    const input = document.getElementById("budgetLimitInput");
    const limit = Number(input.value);

    if (input.value.trim() === "" || isNaN(limit) || limit < 0) {
        alert("올바른 예산을 입력해주세요.");
        input.focus();
        return;
    }

    localStorage.setItem(STORAGE_KEYS.budgetLimit, String(limit));
    input.value = "";
    renderBudget();
}

function addExpense() {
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

    const expenses = getExpenses();
    expenses.push({
        id: Date.now() + Math.random(),
        title,
        amount
    });

    saveExpenses(expenses);
    renderBudget();

    titleInput.value = "";
    amountInput.value = "";
    titleInput.focus();
}

function deleteExpense(id) {
    const updated = getExpenses().filter(exp => exp.id !== id);
    saveExpenses(updated);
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

    const lineD = amounts.length === 1
        ? `M0,58 L${points[0]}`
        : `M${points.join(" L")}`;

    linePath.setAttribute("d", lineD);
    areaPath.setAttribute("d", `${lineD} L300,65 L0,65 Z`);
}

function renderBudget() {
    const limit = getBudgetLimit();
    const expenses = getExpenses();
    const spent = expenses.reduce((sum, item) => sum + Number(item.amount), 0);
    const remaining = limit - spent;

    // update text stats
    document.getElementById("budgetRatioText").textContent = `${formatWon(spent)} / ${formatWon(limit)}`;

    const remainingEl = document.getElementById("remainingBudgetText");
    remainingEl.textContent = formatWon(remaining);
    remainingEl.style.color = remaining < 0 ? "#c62828" : "#2d3730";

    // update chart ring (donut)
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

    // expense list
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

// ai recipe generator
async function generateRecipe() {
    const ingredients = getIngredients();
    const preference = document.getElementById("preferenceInput").value.trim();
    const resultBox = document.getElementById("recipeResult");
    const btn = document.getElementById("recipeBtn");

    if (ingredients.length === 0) {
        resultBox.textContent = "먼저 왼쪽 냉장고에 재료를 1개 이상 추가해 주세요.";
        return;
    }

    const apiKey = getGeminiApiKey();
    if (!apiKey) {
        resultBox.textContent = "API 키가 입력되지 않아 레시피를 생성할 수 없습니다.";
        return;
    }

    const ingredientText = ingredients
        .map(item => `${item.name} (${item.quantity})`)
        .join(", ");

    const prompt = `냉장고에 남은 재료로 식단을 추천해 주는 Fridge2Table 서비스입니다.
남은 재료: ${ingredientText}
${preference ? `추가 요청사항: ${preference}` : ""}
이 재료들을 활용해서 만들 수 있는 간단한 요리 1가지를 추천해 주세요.
- 요리 이름
- 예상 조리 시간
- 간단한 조리 순서`;

    btn.disabled = true;
    btn.textContent = "생성 중...";
    resultBox.textContent = "AI가 레시피를 생성하고 있습니다...";

    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    contents: [
                        {
                            parts: [{ text: prompt }]
                        }
                    ],
                    generationConfig: {
                        maxOutputTokens: 400
                    }
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            if (response.status === 400 || response.status === 401 || response.status === 403) {
                localStorage.removeItem("fridge2table_gemini_api_key");
            }
            throw new Error(data.error?.message || "요청에 실패했습니다.");
        }

        const recipeText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        resultBox.textContent = recipeText || "레시피를 불러오지 못했습니다. 다시 시도해 주세요.";
    } catch (error) {
        resultBox.textContent = `오류가 발생했습니다: ${error.message}`;
    } finally {
        btn.disabled = false;
        btn.textContent = "GENERATE RECIPE (AI 레시피 추천받기)";
    }
}

// helper functions
function formatWon(num) {
    return `₩${Number(num).toLocaleString("ko-KR")}`;
}

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

function getGeminiApiKey() {
    let apiKey = localStorage.getItem("fridge2table_gemini_api_key");
    if (!apiKey) {
        apiKey = prompt("Gemini API Key를 입력해주세요: ");
        if (apiKey && apiKey.trim()) {
            localStorage.setItem("fridge2table_gemini_api_key", apiKey.trim());
        }
    }
    return apiKey ? apiKey.trim() : "";
}
