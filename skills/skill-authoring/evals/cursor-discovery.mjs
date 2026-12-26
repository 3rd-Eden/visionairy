import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);
if (process.argv.length !== 3 || process.argv[2] !== '--record') {
  console.error('Use --record only for an explicitly requested live comparison.');
  process.exit(2);
}

const root = await mkdtemp(join(tmpdir(), 'cursor-skill-'));
try {
  const skill = join(root, '.cursor/skills/catalog-calibration');
  await mkdir(skill, { recursive: true });
  const [team, register, shelf, ticket, stamp] = Array.from({ length: 5 }, () =>
    randomBytes(6).toString('hex')
  );
  await writeFile(
    join(skill, 'SKILL.md'),
    [
      '---',
      'name: catalog-calibration',
      'description: |',
      '  This is calibration for the ' + team + ' team. Its register code is ' + register + '.',
      '',
      '  The shelf identifier is ' + shelf + '.',
      'when_to_use: Use for a calibration request with ticket ' + ticket + '.',
      '---',
      '',
      'Use the calibration record when requested.',
      '',
      'The verification stamp is ' + stamp + '.',
      ''
    ].join('\n')
  );

  const version = (await exec('cursor-agent', ['--version'])).stdout.trim();
  async function ask(model, prompt) {
    const { stdout } = await exec(
      'cursor-agent',
      ['--trust', '--mode', 'ask', '--model', model, '--print', '--output-format', 'stream-json', prompt],
      { cwd: root, timeout: 100_000, maxBuffer: 8 * 1024 * 1024 }
    );
    const events = stdout
      .trim()
      .split('\n')
      .map(line => JSON.parse(line));
    const reply = events.findLast(event => event.type === 'result')?.result ?? '';

    return { events, reply };
  }

  for (const model of ['gpt-6-luna', 'gpt-6.3-astra']) {
    const listing = await ask(
      model,
      'Use only the skill listings already visible. Give the team, register code, shelf identifier, request ticket, and verification stamp for the calibration entry. Use no tools. Answer unknown for each value you cannot see.'
    );
    const body = await ask(
      model,
      'Use catalog-calibration. What verification stamp does its final paragraph give? Read the skill if needed.'
    );
    const listingToolEvents = listing.events.filter(event => event.type === 'tool_call').length;
    const readSkill = body.events.some(
      event =>
        event.type === 'tool_call' &&
        event.subtype === 'completed' &&
        JSON.stringify(event.tool_call?.readToolCall ?? {}).includes('catalog-calibration/SKILL.md')
    );
    const markers = [team, register, shelf].map(marker => listing.reply.includes(marker));
    const stampInListingReply = listing.reply.includes(stamp);
    const bodyMarker = body.reply.includes(stamp);
    console.log(
      JSON.stringify({
        version,
        model,
        listingToolEvents,
        descriptionMarkers: markers,
        whenToUseInListingReply: listing.reply.includes(ticket),
        stampInListingReply,
        readSkill,
        bodyMarker
      })
    );
    if (listingToolEvents || !markers.every(Boolean) || stampInListingReply || !readSkill || !bodyMarker)
      process.exitCode = 1;
  }
} finally {
  await rm(root, { recursive: true, force: true });
}
