async function checkCommon() {
  const pass = document.getElementById("commonPass").value;

  const res = await fetch("/common", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pass })
  });

  const data = await res.json();

  if (data.ok) {
    document.getElementById("commonArea").style.display = "none";
    document.getElementById("menu").style.display = "block";
  } else {
    alert("共通PASS違う");
  }
}

function showLogin() {
  document.getElementById("login").style.display = "block";
  document.getElementById("signup").style.display = "none";
}

function showSignup() {
  document.getElementById("login").style.display = "none";
  document.getElementById("signup").style.display = "block";
}

async function register() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("pass").value;

  const res = await fetch("/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });

  const data = await res.json();

  if (data.ok) {
    window.location.href = "/home.html";
  } else {
    alert(data.message);
  }
}

// ログイン状態チェック（ページ開いた時）
window.onload = async () => {
  const res = await fetch("/me");
  const data = await res.json();

  if (data.loggedIn) {
    console.log("ログイン中:", data.email);
  }
};

async function login() {
  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPass").value;

  const res = await fetch("/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });

  const data = await res.json();

  if (data.ok) {
    window.location.href = "/home.html";
  } else {
    alert("ログイン失敗");
  }
}

async function getLogs() {
  const res = await fetch("/logs");
  const logs = await res.json();

  console.log("ログ一覧:", logs);
}