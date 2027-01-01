declare const fromGit: unique symbol;

/** Names known to this installer and additional names returned by the Git catalog. */
export type SkillName =
  | (string & { readonly [fromGit]: true })
  | 'adversarial'
  | 'agent-setup'
  | 'build-or-reuse'
  | 'draft-and-judge'
  | 'executing-agent-work'
  | 'instruction-retro'
  | 'planning-agent-work'
  | 'project-marketing'
  | 'project-naming'
  | 'research-isolation'
  | 'reversible-codemods'
  | 'skill-authoring'
  | 'synthetic-developer-testing'
  | 'use-subscriptions'
  | 'verifying-agent-work'
  | 'vision-and-scope'
  | 'walkthrough'
  | 'writing-agent-evals'
  | 'writing-code'
  | 'writing-tests';

/** A Visionairy skill and its default task folder. */
export interface Skill {
  /** Stable identifier for selection and direct invocation. */
  name: SkillName;
  /** Short trigger used by Agent Setup. */
  task: string;
  description: string;
  /** A null value selects the flat layout. */
  folder: string | null;
}

export interface InstallOptions {
  /** Existing project root. Defaults to the current working directory. */
  cwd?: string;
  /** Target for the project. Defaults to the saved agent or Codex. */
  agent?: 'codex' | 'claude-code';
  /** Select named skills or 'all'. Omit to update the saved selection or start with all skills. */
  skills?: readonly SkillName[] | 'all';
  /** Override task folders by skill name. The skill keeps its original identifier. */
  folders?: Readonly<Partial<Record<SkillName, string>>>;
  /** Omit task folders. Claude Code always uses a flat layout. */
  flat?: boolean;
  /** Preview the changes without writing files. */
  dryRun?: boolean;
  /** Reject changes to the Git commit, actions and paths since this dry run. */
  reviewed?: Installation;
  /** Create or update generated project instructions. Defaults to false. */
  instructions?: boolean;
  /** Include the proposed AGENTS.md text when instructions change. It can contain local guidance. */
  includeMarkdown?: boolean;
  /** Show the folders that would apply to all skills, including those outside the selection. */
  includeCatalog?: boolean;
}

export interface Placement {
  name: SkillName;
  folder: string | null;
  /** Project-relative directory containing SKILL.md. */
  path: string;
  action: 'add' | 'keep' | 'move' | 'update';
  /** Previous project-relative directory for a move. */
  from?: string;
}

export interface Installation {
  cwd: string;
  /** Full Git commit ID of the skills checked for this run. */
  revision: string;
  agent: 'codex' | 'claude-code';
  dryRun: boolean;
  skills: Placement[];
  instructions: 'create' | 'update' | 'keep' | 'preserve' | 'skip';
  /** Full proposed AGENTS.md when requested and a change is available. */
  markdown?: string;
  /** All choices with the project's folders when requested. The skills array contains the selection. */
  catalog?: Skill[];
  /** Whether the project has a VISION.md file. */
  vision: boolean;
}

/** List the skills on main in the same order as the Agent Setup table. */
export function list(): Promise<Skill[]>;

/** Return a reason to reject a task folder, or undefined if the name is valid. */
export function folderError(folder: string): string | undefined;

/** Return the project-relative skill directory for this folder and agent. */
export function skillPath(skill: Pick<Skill, 'name' | 'folder'>, agent?: Installation['agent']): string;

/** Install selected Visionairy skills. Reject conflicts before replacing local work. */
export function install(options?: InstallOptions): Promise<Installation>;
