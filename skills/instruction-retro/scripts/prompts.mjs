import { createReadStream } from 'node:fs';
import { lstat, readdir, realpath } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { argv, cwd, env } from 'node:process';

const [path, ...extra] = argv.slice(2);
async function* lines(file) {
  const input = createReadStream(file);
  try {
    yield* createInterface({ input, crlfDelay: Infinity });
  } finally {
    input.destroy();
  }
}

function* remarks(prompts) {
  for (const { line, text } of prompts) {
    if (/^\s*<(?:environment_context|skill|turn_aborted|system-reminder|local-command-|command-name|subagent_notification)\b/.test(text)) continue;
    if (!text.trimStart().startsWith('<send_user_message_question_reply>')) {
      yield { line, text };
      continue;
    }

    const reply = text.trim().slice('<send_user_message_question_reply>'.length, -'</send_user_message_question_reply>'.length);
    for (const { answer } of JSON.parse(reply)) {
      if (typeof answer === 'string' && answer.trim()) yield { line, answer };
    }
  }
}

if (!path || extra.length) {
  console.error('Use --list from the repository root or pass one local conversation.jsonl file.');
  process.exitCode = 2;
} else if (path === '--list') {
  const root = join(env.CODEX_HOME ?? join(homedir(), '.codex'), 'sessions');
  const here = await realpath(cwd());
  let skipped = 0;
  const files = await readdir(root, { recursive: true, withFileTypes: true }).catch(error => {
    if (error.code !== 'ENOENT') throw error;

    return [];
  });
  for (const entry of files) {
    if (!entry.isFile() || !entry.name.endsWith('.jsonl')) continue;
    const file = join(entry.parentPath, entry.name);
    try {
      for await (const header of lines(file)) {
        const { type, payload } = JSON.parse(header);
        if (type === 'session_meta' && ['cli', 'vscode'].includes(payload.source) &&
          !payload.forked_from_id && typeof payload.cwd === 'string' &&
          (payload.cwd === here || await realpath(payload.cwd).catch(() => null) === here)) console.log(file);
        break;
      }
    } catch {
      skipped++;
    }
  }
  if (skipped) console.error('Unreadable session headers skipped', skipped);
} else {
  let line = 0;
  try {
    if (!path.endsWith('.jsonl') || !(await lstat(path)).isFile()) throw Error();
    const submitted = [];
    const legacy = [];
    const seen = new Set();
    for await (const row of lines(path)) {
      line++;
      if (!row.trim()) continue;
      const { type, payload, ...fields } = JSON.parse(row);
      if (type === 'session_meta' && (payload?.source?.subagent || payload?.forked_from_id)) throw Error();
      let content;
      let id;
      if (type === 'event_msg' && payload?.type === 'item_completed' && payload.item?.type === 'UserMessage') {
        ({ content, id } = payload.item);
      } else if (type === 'event_msg' && payload?.type === 'user_message') {
        if (typeof payload.message === 'string' && payload.message.trim()) legacy.push({ line, text: payload.message });
        continue;
      } else if (type === 'user' && fields.message?.role === 'user' && !fields.isMeta &&
        !fields.isSidechain && !fields.isCompactSummary && !fields.toolUseResult) {
        content = fields.message.content;
        id = fields.uuid;
        if (Array.isArray(content) && content.some(part => part.type === 'tool_result')) continue;
      } else continue;

      if (id && seen.has(id)) continue;
      const text = Array.isArray(content)
        ? content.filter(part => part.type === 'text').map(part => part.text).join('\n')
        : content;
      if (typeof text !== 'string' || !text.trim()) continue;
      if (id) seen.add(id);
      submitted.push({ line, text });
    }
    const prompts = [...remarks(submitted.length ? submitted : legacy)];
    if (!prompts.length) {
      console.error('No supported submitted messages found.');
      process.exitCode = 1;
    }
    for (const entry of prompts) console.log(JSON.stringify(entry));
  } catch {
    console.error('Cannot read this conversation as a direct session. Check the file and JSONL line', line);
    process.exitCode = 2;
  }
}
