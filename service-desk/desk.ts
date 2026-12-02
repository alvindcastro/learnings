import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { DatabaseSync } from 'node:sqlite'

const runbook = readFileSync(new URL('./runbook.txt', import.meta.url), 'utf8')
  .split(/\r?\n\r?\n/)
const requestCommand = 'request reports'

export function setup(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY, owner TEXT, reason TEXT, status TEXT
    );
    INSERT OR IGNORE INTO tickets (id, owner, reason, status) VALUES
      (1001, 'Avery', 'Monthly close', 'Pending'),
      (1002, 'Sam', 'Budget review', 'Approved');
  `)
}

export class Session {
  private readonly db: DatabaseSync
  private reason: string | undefined

  constructor(db: DatabaseSync) {
    this.db = db
  }

  reply(message: string): string {
    const text = message.trim()
    const command = text.toLowerCase()

    if (this.reason !== undefined) {
      if (command === 'cancel') {
        this.reason = undefined
        return 'Draft discarded.'
      }
      if (command !== 'confirm') return 'Enter confirm to submit or cancel to discard.'

      const ticket = this.db.prepare(
        "INSERT INTO tickets (owner, reason, status) VALUES ('Avery', ?, 'Pending')"
      ).run(this.reason)
      this.reason = undefined
      return `T-${ticket.lastInsertRowid} submitted. Status: Pending.`
    }

    if (command.startsWith('how')) {
      if (command.includes('ticket')) return runbook[2]
      if (command.includes('access') || command.includes('reports')) return runbook[1]
    }

    const ticket = /^(?:status\s+)?t-(\d{1,9})$/.exec(command)
    if (ticket) {
      const row = this.db.prepare(
        "SELECT status FROM tickets WHERE id = ? AND owner = 'Avery'"
      ).get(Number(ticket[1]))
      return row ? `Status: ${row.status}.` : 'Ticket unavailable.'
    }

    if (command.startsWith(requestCommand)) {
      const reason = text.slice(requestCommand.length).replace(/^[ :]+|[ :]+$/g, '')
      if (!reason) return 'Enter request reports: followed by your business reason.'
      this.reason = reason
      return `Request Reports read access for '${reason}'? Enter confirm or cancel.`
    }
    return 'Try: How do I request access? | status T-1001 | request reports: monthly close'
  }
}

export function review(db: DatabaseSync, ticket: number, decision: string): string {
  if (decision !== 'Approved' && decision !== 'Denied') return 'Choose Approved or Denied.'
  const result = db.prepare(
    "UPDATE tickets SET status = ? WHERE id = ? AND status = 'Pending'"
  ).run(decision, ticket)
  return result.changes ? 'Decision recorded.' : 'No pending ticket matched.'
}

async function runConsole(db: DatabaseSync): Promise<void> {
  const agent = new Session(db)
  const input = createInterface({ input: process.stdin, output: process.stdout, crlfDelay: Infinity })
  const lines = input[Symbol.asyncIterator]()
  async function prompt(label: string): Promise<string | undefined> {
    process.stdout.write(label)
    const line = await lines.next()
    return line.done ? undefined : line.value.trim()
  }

  console.log('Practice desk | Avery | enter help, reviewer, or quit')
  try {
    while (true) {
      const line = await prompt('> ')
      if (line === undefined || line.toLowerCase() === 'quit') break
      if (line.toLowerCase() !== 'reviewer') {
        console.log(agent.reply(line))
        continue
      }
      console.log('Simulated reviewer console. Pending requests:')
      const pending = db.prepare("SELECT id, owner, reason FROM tickets WHERE status = 'Pending'")
      for (const row of pending.all()) console.log(`${row.id} | ${row.owner} | ${row.reason}`)

      const number = await prompt('Ticket number (digits only, blank to return): ')
      if (number === undefined) break
      if (!/^\d{1,9}$/.test(number)) continue
      const decision = await prompt('Approved or Denied: ')
      if (decision === undefined) break
      const normalized = decision.slice(0, 1).toUpperCase() + decision.slice(1).toLowerCase()
      console.log(review(db, Number(number), normalized))
    }
  } finally {
    input.close()
  }
}

if (import.meta.main) {
  const db = new DatabaseSync(new URL('./practice.sqlite', import.meta.url))
  try {
    setup(db)
    await runConsole(db)
  } finally {
    db.close()
  }
}
