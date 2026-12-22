import test from 'node:test'
import assert from 'node:assert/strict'
import { tasks } from '../electron/course/index.js'
import { runGit } from '../electron/git.js'
const run = (id, code) => runGit(tasks.get(id), code, true)
const history = [...tasks.values()].filter((t) => t.history)

test('рівнозначні записи перегляду Git зараховуються', async () => {
  const results = await Promise.all([
    run('git-1-6', 'git show --stat'),
    run('git-1-2', 'git status -s'),
    run('git-2-4', 'git add test.ts\ngit diff --staged'),
    run('git-9-3', 'git log --oneline v1.0..main'),
    run('git-9-4', "git log --oneline -S 'DEBUG'"),
  ])
  for (const r of results) assert.equal(r.ok, true)
})
test('помилка Git показує команду учня без внутрішніх параметрів', async () => {
  await assert.rejects(run('git-3-4', 'git status --short\ngit switch qa'), (e) => {
    assert.match(e.message, /^\$ git status --short\n/)
    assert.match(e.message, /\$ git switch qa\nfatal: invalid reference: qa/)
    assert.doesNotMatch(e.message, /Command failed|hooksPath|protocol\.allow/)
    return true
  })
})
test('вправи з історією приймають розв’язок і відхиляють бездіяльність', async () => {
  assert.equal(history.length, 11)
  await Promise.all(
    history.map(async (task) => {
      assert.equal((await run(task.id, task.solution)).ok, true, task.title)
      assert.equal((await run(task.id, 'git status')).ok, false, task.title)
    }),
  )
})
test('скасування розрізняє revert, amend і три режими reset', async () => {
  const wrong = [
    ['git-8-1', 'git reset --hard HEAD~1'],
    ['git-8-2', 'git commit --amend -m "Update docs"'],
    ['git-8-3', 'git commit --amend --no-edit'],
    ['git-8-4', 'git reset HEAD~1'],
    ['git-8-5', 'git reset --soft HEAD~1\ngit restore README.md'],
    ['git-9-1', 'git tag v1.2'],
    ['git-9-2', 'git tag v1.1'],
    ['git-9-2', 'git tag -a v1.1 -m "Release"'],
  ]
  const right = [
    ['git-8-1', 'git revert HEAD'],
    ['git-8-4', 'git reset --soft HEAD^'],
    ['git-8-5', 'git reset --hard HEAD~1'],
  ]
  await Promise.all([
    ...wrong.map(async ([id, code]) => assert.equal((await run(id, code)).ok, false, code)),
    ...right.map(async ([id, code]) => assert.equal((await run(id, code)).ok, true, code)),
  ])
})
test('нові форми команд не відкривають довільні параметри', async () => {
  for (const code of [
    'git reset --hard HEAD~5',
    'git reset --hard main',
    'git tag -d v1.0',
    'git tag v1.1 HEAD~1 --force',
    'git log --oneline -S x --output=/tmp/x',
    'git log -- ../secret',
    'git blame --contents /etc/passwd README.md',
    'git commit --amend --author="x <x@x>"',
    'git revert --strategy=x HEAD',
    'git restore --source=HEAD~1 README.md',
  ])
    await assert.rejects(run('git-8-1', code), /Перевір команду/, code)
})
