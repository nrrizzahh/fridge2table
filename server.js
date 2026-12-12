const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// default accounts pre-loaded on server startup (test & admin)
const USERS = {
    test: { password: "1234", role: "user" },
    admin: { password: "1234", role: "admin" }
};

// default initial data pre-loaded for each account
const userData = {
    test: {
        ingredients: [
            { id: 1, name: "계란", quantity: "4개" },
            { id: 2, name: "양파", quantity: "1개" },
            { id: 3, name: "김치", quantity: "1통" }
        ],
        budgetLimit: 100000,
        expenses: [
            { id: 101, title: "마트 장보기", amount: 25000 }
        ]
    },
    admin: {
        ingredients: [
            { id: 1, name: "스팸", quantity: "1캔" },
            { id: 2, name: "대파", quantity: "2대" }
        ],
        budgetLimit: 150000,
        expenses: [
            { id: 101, title: "식재료 구매", amount: 32000 }
        ]
    }
};

// login API
app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    const account = USERS[username];

    if (!account || account.password !== password) {
        return res.status(401).json({ error: "아이디 또는 비밀번호가 올바르지 않습니다." });
    }

    res.json({ ok: true, username, role: account.role });
});

// sign Up API
app.post("/api/signup", (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ error: "아이디와 비밀번호를 모두 입력해주세요." });
    }
    if (USERS[username]) {
        return res.status(409).json({ error: "이미 존재하는 아이디입니다." });
    }

    USERS[username] = { password, role: "user" };
    userData[username] = { ingredients: [], budgetLimit: 0, expenses: [] };
    res.json({ ok: true, username });
});

// all user data, including ingredients, budget limit, and expenses
app.get("/api/data", (req, res) => {
    const user = req.query.user;
    if (!userData[user]) {
        return res.status(404).json({ error: "사용자를 찾을 수 없습니다." });
    }
    res.json(userData[user]);
});

app.post("/api/ingredients", (req, res) => {
    const { user, name, quantity } = req.body;
    if (!userData[user]) return res.status(404).json({ error: "사용자를 찾을 수 없습니다." });
    if (!name) return res.status(400).json({ error: "재료 이름을 입력해주세요." });

    const newItem = {
        id: Date.now() + Math.random(),
        name,
        quantity: quantity || "수량 없음"
    };
    userData[user].ingredients.push(newItem);
    res.json(userData[user].ingredients);
});

app.delete("/api/ingredients/:id", (req, res) => {
    const user = req.query.user;
    const id = Number(req.params.id);
    if (!userData[user]) return res.status(404).json({ error: "사용자를 찾을 수 없습니다." });

    userData[user].ingredients = userData[user].ingredients.filter(item => item.id !== id);
    res.json(userData[user].ingredients);
});

// monthly budget limit
app.post("/api/budget", (req, res) => {
    const { user, limit } = req.body;
    if (!userData[user]) return res.status(404).json({ error: "사용자를 찾을 수 없습니다." });

    userData[user].budgetLimit = Number(limit) || 0;
    res.json({ budgetLimit: userData[user].budgetLimit });
});

// add expense
app.post("/api/expenses", (req, res) => {
    const { user, title, amount } = req.body;
    if (!userData[user]) return res.status(404).json({ error: "사용자를 찾을 수 없습니다." });
    if (!title || !amount || Number(amount) <= 0) {
        return res.status(400).json({ error: "올바른 지출 내역과 금액을 입력해주세요." });
    }

    const newExp = {
        id: Date.now() + Math.random(),
        title,
        amount: Number(amount)
    };
    userData[user].expenses.push(newExp);
    res.json(userData[user].expenses);
});

// delete expense
app.delete("/api/expenses/:id", (req, res) => {
    const user = req.query.user;
    const id = Number(req.params.id);
    if (!userData[user]) return res.status(404).json({ error: "사용자를 찾을 수 없습니다." });

    userData[user].expenses = userData[user].expenses.filter(exp => exp.id !== id);
    res.json(userData[user].expenses);
});

// AI Recipe Generator 
app.post("/api/recipe", async (req, res) => {
    const { user, preference } = req.body;
    if (!userData[user]) return res.status(404).json({ error: "사용자를 찾을 수 없습니다." });

    const ingredients = userData[user].ingredients;
    if (ingredients.length === 0) {
        return res.status(400).json({ error: "먼저 냉장고에 재료를 1개 이상 추가해 주세요." });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ error: "서버에 GEMINI_API_KEY가 설정되지 않았습니다." });
    }

    const ingredientText = ingredients.map(item => `${item.name} (${item.quantity})`).join(", ");
    const prompt = `냉장고에 남은 재료로 식단을 추천해 주는 Fridge2Table 서비스입니다.
남은 재료: ${ingredientText}
${preference ? `추가 요청사항: ${preference}` : ""}
인사말 없이 바로 아래 형식에 맞춰 간단한 요리 1가지를 추천해 주세요. 마크다운 기호(*, **, #)는 사용하지 마세요.
- 요리 이름:
- 예상 조리 시간:
- 간단한 조리 순서 (3~4단계):`;

const models = ["gemini-3.8-flash", "gemini-3.5-flash-lite"];

    try {
        for (const model of models) {
            const bodyPayload = {
                contents: [{ parts: [{ text: prompt }] }]
            };
            if (model === "gemini-3.8-flash") {
                bodyPayload.generationConfig = { thinkingConfig: { thinkingLevel: "low" } };
            }

            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    signal: AbortSignal.timeout(15000),
                    body: JSON.stringify(bodyPayload)
                }
            );

            const data = await response.json();
            if (response.ok) {
                const parts = data.candidates?.[0]?.content?.parts || [];
                const recipe = parts
                    .filter(p => !p.thought && p.text)
                    .map(p => p.text)
                    .join("") || "레시피를 불러오지 못했습니다.";
                return res.json({ recipe });
            }

            // If 429 (quota) or 503 (overloaded), try the next model
            if (response.status !== 429 && response.status !== 503) {
                return res.status(response.status).json({ error: data.error?.message || "AI 요청 실패" });
            }
        }

        // Safe fallback if all free-tier quotas are temporarily exhausted
        const mainItem = ingredients[0].name;
        const allItems = ingredients.map(i => i.name).join(", ");
        return res.json({
            recipe: `- 요리 이름: ${mainItem} 볶음밥\n- 예상 조리 시간: 15분\n- 간단한 조리 순서:\n1. 냉장고 재료(${allItems})를 먹기 좋은 크기로 썰어줍니다.\n2. 팬에 식용유를 두르고 재료를 중불에서 3~4분간 볶아줍니다.\n3. 밥과 간장(또는 소금)을 넣고 골고루 볶아 마무리합니다.`
        });
    } catch (error) {
        res.status(500).json({ error: "AI 응답 시간이 초과되었습니다. 잠시 후 다시 눌러주세요." });
    }
});
app.listen(PORT, () => {
    console.log(`Fridge2Table server running at http://localhost:${PORT}`);
}); 