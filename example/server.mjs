import { createServer } from 'node:http'
createServer((req, res) => {
  if (req.url === '/session') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'unsafe-inline'")
    return res.end(`<!doctype html><html lang="uk"><meta charset="utf-8"><title>Навчальна сесія</title>
    <main><button>Увійти</button><output></output></main>
    <script>
    function show(){document.querySelector('output').textContent=localStorage.getItem('role')==='tester'?'Тестувальник':'Гість'}
    document.querySelector('button').onclick=()=>{localStorage.setItem('role','tester');show()}
    show()
    </script></html>`)
  }
  if (req.url === '/api/profile') {
    res.setHeader('Content-Type', 'application/json')
    return res.end(JSON.stringify({ name: 'Оля', active: true }))
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.end(`<!doctype html><html lang="uk"><meta charset="utf-8"><title>Крок · Профіль</title>
 <main><h1>Профіль</h1><label>Пошта<input type="text" id="email"></label>
 <button id="save">Зберегти</button><button id="load">Завантажити</button><output id="result"></output></main>
 <script>
 const get=id=>document.getElementById(id)
 get('save').onclick=()=>get('result').textContent=get('email').value.includes('@')?'Збережено':'Некоректна пошта'
 get('load').onclick=async()=>{
  const response=await fetch('/api/profile')
  const user=await response.json()
  get('result').textContent=user.name
 }
 </script></html>`)
}).listen(4186, '127.0.0.1')
