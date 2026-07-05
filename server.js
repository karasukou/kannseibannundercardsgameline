
const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const app = express();
const PORT = process.env.PORT || 3000;
const crypto = require("crypto");
/* -----------------------
   基本設定
----------------------- */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname));
app.use("/uploads", express.static("uploads"));

/* -----------------------
   データ
----------------------- */
const USERS_FILE = "./users.json";
const POSTS_FILE = "./posts.json";
const COMMENTS_FILE = "./comments.json";
const SESSION_FILE = "./sessions.json";
let users = {};
let loginLogs = [];
if (!fs.existsSync(COMMENTS_FILE)) {
  fs.writeFileSync(COMMENTS_FILE, "[]");
}
/* -----------------------
   初期読み込み
----------------------- */
if (fs.existsSync(USERS_FILE)) {
  users = JSON.parse(fs.readFileSync(USERS_FILE, "utf8"));
}

if (!fs.existsSync(POSTS_FILE)) {
  fs.writeFileSync(POSTS_FILE, "[]");
}
if (!fs.existsSync(SESSION_FILE)) {
  fs.writeFileSync(SESSION_FILE, "[]");
}
/* -----------------------
   ユーティリティ
----------------------- */
function saveUsers() {

  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}
function loadSessions() {
  return JSON.parse(fs.readFileSync(SESSION_FILE, "utf8"));
}

function saveSessions(data) {
  fs.writeFileSync(
    SESSION_FILE,
    JSON.stringify(data, null, 2)
  );
}

function getUser(req) {
  const cookie = req.headers.cookie;
  if (!cookie) return null;

  const cookies = {};

  cookie.split(";").forEach(c => {
    const parts = c.trim().split("=");
    cookies[parts[0]] = decodeURIComponent(parts[1]);
  });

  

  return cookies.user || null;
}

/* -----------------------
   ファイルアップロード設定
----------------------- */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

/* -----------------------
   共通パスワード
----------------------- */
const COMMON_PASS = "nisidanokonetakarasukou";

app.post("/common", (req, res) => {
  if (req.body.pass === COMMON_PASS) {
    return res.json({ ok: true });
  }
  res.json({ ok: false });
});

/* -----------------------
   登録
----------------------- */
app.post("/register", (req, res) => {
  const { email, password } = req.body;

  if (users[email]) {
    return res.json({ ok: false });
  }

  users[email] = {
    password,
    nickname: email.split("@")[0],
    icon: "/uploads/default.png"
  };

  saveUsers();
  
const sessionId = crypto.randomUUID();

let sessions = loadSessions();

sessions.push({
    id: sessionId,
    email: email,
    nickname: users[email].nickname,
    ip:req.ip,
    userAgent:req.headers["user-agent"],
    loginTime:new Date().toLocaleString(),
    lastSeen:new Date().toLocaleString()
});

saveSessions(sessions);
res.setHeader("Set-Cookie", [
  `user=${encodeURIComponent(email)}; Path=/; Max-Age=604800; HttpOnly; SameSite=Lax`,
  `sessionId=${sessionId}; Path=/; Max-Age=604800; HttpOnly; SameSite=Lax`
]);
  res.json({ ok: true });
});

/* -----------------------
   ログイン
----------------------- */
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (users[email] && users[email].password === password) {

  loginLogs.push({
    email,
    time: new Date().toLocaleString("ja-JP")
  });

  const sessionId = crypto.randomUUID();

  let sessions = loadSessions();

  sessions.push({
    id: sessionId,
    email: email,
    nickname: users[email].nickname,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
    loginTime: new Date().toLocaleString(),
    lastSeen: new Date().toLocaleString()
  });

  saveSessions(sessions);

  res.setHeader("Set-Cookie", [
    `user=${encodeURIComponent(email)}; Path=/; Max-Age=604800; HttpOnly; SameSite=Lax`,
    `sessionId=${sessionId}; Path=/; Max-Age=604800; HttpOnly; SameSite=Lax`
  ]);

  return res.json({ ok: true });
}
  res.json({ ok: false });
});

/* -----------------------
   自分情報
----------------------- */
app.get("/me", (req, res) => {
  const user = getUser(req);

  if (user && users[user]) {
    return res.json({
      loggedIn: true,
      email: user,
      nickname: users[user].nickname,
      icon: users[user].icon
    });
  }

  res.json({ loggedIn: false });
});

/* -----------------------
   プロフィール更新
----------------------- */
app.post("/profile", upload.single("file"), (req, res) => {
  const user = getUser(req);

  if (!user || !users[user]) {
    return res.status(403).json({ ok: false });
  }

  const { nickname } = req.body;

  users[user].nickname = nickname;

  if (req.file) {
    users[user].icon = "/uploads/" + req.file.filename;
  }

  saveUsers();
  res.json({ ok: true });
});

/* -----------------------
   投稿取得
----------------------- */
app.get("/posts", (req, res) => {
  const posts = JSON.parse(fs.readFileSync(POSTS_FILE, "utf8"));
  res.json(posts);
});

/* -----------------------
   投稿（ファイル付き）
----------------------- */
app.post("/posts", upload.single("file"), (req, res) => {

   // ←これ入れて

  const user = getUser(req);

 if (user !== "ryo.say0831@gmail.com") {
  return res.status(403).json({ ok: false });
}

  const posts = JSON.parse(fs.readFileSync("./posts.json", "utf8"));

posts.unshift({
  author: user,
  nickname: users[user].nickname,
  icon: users[user].icon,
  text: req.body.text,
  file: req.file ? "/uploads/" + req.file.filename : null,
  time: new Date().toLocaleString()
});

  fs.writeFileSync("./posts.json", JSON.stringify(posts, null, 2));

  res.json({ ok: true });
});
/* -----------------------
   管理者ログインログ
----------------------- */
app.get("/admin/logs", (req, res) => {
  const user = getUser(req);

  if (user !== "ryo.say0831@gmail.com") {
    return res.status(403).send("管理者のみ");
  }

  res.json(loginLogs);
});

/* -----------------------
   ログアウト
----------------------- */
app.get("/logout", (req, res) => {
  res.setHeader("Set-Cookie", "user=; Path=/; Max-Age=0");
  res.redirect("/");
});

/* -----------------------
   起動
----------------------- */
app.listen(PORT, () => {
  console.log(`Server running on ${PORT}`);
});
let comments = [];

app.get("/comments", (req, res) => {

  const comments = JSON.parse(
    fs.readFileSync(COMMENTS_FILE,"utf8")
  );

  res.json(comments);

});

app.post("/comments", (req, res) => {

  const user = getUser(req);
  if (!user) return res.status(403).json({ ok: false });
const comments = JSON.parse(
  fs.readFileSync(COMMENTS_FILE,"utf8")
);
comments.push({
  author: user,
  nickname: users[user].nickname,
  icon: users[user].icon,
  text: req.body.text,
  time: new Date().toLocaleString()
});
fs.writeFileSync(
  COMMENTS_FILE,
  JSON.stringify(comments,null,2)
);
  res.json({ ok: true });
});
app.post("/deletePost", (req, res) => {

  const user = getUser(req);
  const { index } = req.body;

  const posts = JSON.parse(fs.readFileSync(POSTS_FILE, "utf8"));

  if (!posts[index]) {
    return res.status(404).json({ ok: false });
  }

  const isAdmin = user === "ryo.say0831@gmail.com";
  const isMine = posts[index].author === user;

  if (!isAdmin && !isMine) {
    return res.status(403).json({ ok: false });
  }

  posts.splice(index, 1);

  fs.writeFileSync(POSTS_FILE, JSON.stringify(posts, null, 2));

  res.json({ ok: true });

});


function getNickname(req) {
  const email = getUser(req);
  if (!email) return "名無し";

  const users = JSON.parse(fs.readFileSync("users.json", "utf8"));

  if (users[email] && users[email].nickname) {
    return users[email].nickname;
  }

  return email;
}


function loadSessions(){
    return JSON.parse(fs.readFileSync(SESSION_FILE,"utf8"));
}

function saveSessions(data){
    fs.writeFileSync(
        SESSION_FILE,
        JSON.stringify(data,null,2)
    );
}
app.get("/sessions", (req, res) => {

  if (getUser(req) !== "ryo.say0831@gmail.com") {
    return res.sendStatus(403);
  }

  const sessions = loadSessions();

  res.json(sessions);

});

async function deleteComment(index){

  if(!confirm("コメントを削除しますか？")) return;

  const res = await fetch("/deleteComment",{
    method:"POST",
    credentials:"include",
    headers:{
      "Content-Type":"application/json"
    },
    body:JSON.stringify({index})
  });

  const data = await res.json();

  if(data.ok){
    load();
  }else{
    alert("削除できません");
  }

}
app.post("/deleteComment",(req,res)=>{

  const user=getUser(req);
  const comments = JSON.parse(
  fs.readFileSync(COMMENTS_FILE,"utf8")
);
  const {index}=req.body;

  if(!comments[index]){
    return res.status(404).json({ok:false});
  }

  const isAdmin=user==="ryo.say0831@gmail.com";
  const isMine=comments[index].author===user;

  if(!isAdmin && !isMine){
    return res.status(403).json({ok:false});
  }

  comments.splice(index,1);
fs.writeFileSync(
  COMMENTS_FILE,
  JSON.stringify(comments,null,2)
);
  res.json({ok:true});

});