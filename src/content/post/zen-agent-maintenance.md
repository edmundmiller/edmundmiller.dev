---
title: 'Zen and the Art of Agent Maintenance'
description: 'Agent maintenance is not overhead: it is the practice of making automation inspectable, deliberate, and accountable to the life it serves.'
author: Edmund Miller
publishDate: 2026-07-24
updatedDate: 2026-12-07
tags: ['ai', 'agents', 'automation', 'craftsmanship']
draft: true
---

:::note{title="Hatchery: rough outline" collapsible="true" collapsed="true"}

Working thesis: I want to outsource running the agent without outsourcing the judgment about what it should do.

1. **Why now:** threepointone points to Claude Managed Agents; the quoted announcement puts agent configuration under Terraform review. Managed does not have to mean invisible.
2. **The staging ground:** keep the original idea of testing workflows in Codex, Claude, or Cursor before committing to their upkeep.
3. **What earns maintenance:** useful behavior, clear permissions, evidence of success, and a way to notice stale assumptions. Graduation need not mean self-hosting.
4. **Alchemy's concrete example:** processes and tools are separate from the Pi or OpenCode harness. Storage, sandbox access, and crash recovery are decisions I can inspect, not details to wish away.
5. **Pirsig and quality:** a technically correct briefing can still waste attention. Use one small maintenance example to connect the machinery to the life it serves.
6. **The trap:** do not turn owning the agent into a new yak herd. Witcheer's Hermes example favors starting with one profile; split for a real boundary, and do not confuse profiles with sandboxes. A checklist or managed session may still be enough.
7. **Ending:** maintenance is the feedback loop, not a requirement to build every component myself.

This is a seed draft, not a publication-ready essay. Keep `draft: true` until the voice pass and evidence gaps below are resolved.

:::

In [threepointone's post](https://x.com/threepointone/status/2128789812606075139), the pitch is short: “I'm going to have all of you on the CMA train promptly.” CMA is [Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview). Anthropic runs the agent loop, tools, and runtime so I don't have to build them.

But the [announcement he quotes](https://x.com/ClaudeDevs/status/2128621163396088106) is about Terraform. Define agents, workspaces, and members as code. Review the changes with `terraform plan`.

That combination is more interesting to me than another way to start an agent. Someone else can run the machinery while I keep a reviewable description of what I've asked it to do.

I have started treating Codex less like a destination and more like a staging ground.

It is where I can move quickly: specify a piece of business logic, try an automation, inspect the result the next day, and decide whether it is worth keeping. Claude and Cursor can play a similar role. They are managed environments in which an idea can become concrete before I am certain that it deserves a permanent home.

The important word is _temporary_. I do not want to accumulate chats or background tasks. I want to discover behavior that survives ordinary life. When one does, I want its rules somewhere I can maintain them. That might mean a workflow in [Flue](https://flueframework.com/) or [Eve](https://eve.dev/docs/introduction). It might also mean configuration for a managed service. Moving out of a chat does not have to mean moving onto my own server.

That sounds backward. The usual promise of agents is that they eliminate maintenance. You tell a capable system what you want, it acts, and you get your time back. Why voluntarily graduate from a polished managed product into the work of owning prompts, tools, schedules, permissions, state, logs, and failures?

Because the maintenance is not incidental to the value. It is where I find out what the agent is actually doing.

## The defaults hiding inside a managed agent

Managed agents are useful precisely because they make progress easy. They provide a model, an interface, a tool surface, and a set of defaults that are sensible often enough to get started. That is a gift at the beginning of a project.

But every default is also a decision somebody else has made about how work should proceed. How much context should the agent see? Which tools should it reach for? When should it interrupt? What may it change without asking? Which failure is recoverable? What counts as success?

In a managed session, those answers can stay pleasantly invisible until they matter. A result may look correct while relying on stale context. A helpful action may arrive after the moment when it was useful. An agent may carry out the wrong plan faithfully because the underlying assumption was never visible enough to challenge.

This is not an argument that managed agents are bad, nor that every task deserves a self-hosted replacement. It is an argument against confusing convenience with understanding.

I want managed systems in the early part of the lifecycle. I want a place to think in public with a model, turn vague intentions into specifications, and throw away weak ideas cheaply. But a behavior that becomes durable—something that touches a household, a knowledge base, a recurring work practice, or another person’s time—should not remain a mysterious convenience just because it began that way.

It should become inspectable.

## Graduation is a test, not a promotion

I do not think of this as a hierarchy in which an owned agent is inherently superior to a managed one. It is a lifecycle.

A managed agent is often the right place to ask: _What would this workflow even be?_ I can use Codex, Claude, or Cursor to write down the rules, sketch the tool calls, and test whether the task is coherent. I think of that as writing business-rules notes: ordinary decisions about groceries, reminders, research, finances, and a home-assistant-like system of preferences and constraints.

That first version should be cheap to revise. It is still a hypothesis.

The systems I maintain more directly have a different job. The instructions, tool access, triggers, and checks need a home outside my memory of a conversation. I want to review a change without reconstructing three chats to find out why the agent has permission to do something.

The [Anthropic Terraform provider](https://registry.terraform.io/providers/anthropics/anthropic/latest/docs) makes part of that possible for a managed runtime. It manages agent and environment configuration as well as organization resources. It is still in public beta. A plan can show me a configuration change; it cannot tell me whether tomorrow's briefing will be useful. Its docs also warn that state and plans contain prompts and other configuration in plain text. Reviewable does not mean safe to put in a public repository.

Harrison Chase describes the same boundary as [owning your intelligence](https://x.com/hwchase17/status/2081002647814094888): controlling the agent system, its economics, quality, risk, and the feedback loop that improves it.

A workflow earns graduation when I can answer basic questions without hand-waving:

- What triggers it, and why then?
- Which information may it use?
- What action may it take on its own?
- What evidence will show me that it worked?
- How will I notice when its assumptions have gone stale?

If I cannot answer those, the workflow is not ready for durable automation. It belongs back in the staging ground.

This is where agent building resembles a practice that software culture sometimes treats as beneath invention: maintenance. The glamorous moment is the first successful run. The consequential moments come later—after a provider changes behavior, a source moves, a permission turns out to be too broad, or a seemingly harmless notification becomes noise. The system either teaches me something about the situation it was meant to serve, or it silently drifts away from it.

## The harness is a part I should be able to name

[Alchemy's AI setup](https://alchemy.run/ai/) gives this idea a concrete shape. A process describes the work in prose, with references to the tools and other processes it uses. The harness—the loop that asks the model, runs tools, and keeps going—is supplied separately through an Effect Layer.

Alchemy has implementations for both [Pi](https://alchemy.run/ai/pi/) and [OpenCode](https://alchemy.run/ai/opencode/). Its [issue-board tutorial](https://alchemy.run/ai/tutorial/part-4/) swaps the Pi harness, coding tools, and storage for OpenCode's. The process, its prose, the board, policy, and application tools stay the same.

That is the interesting bit. I can describe how an issue should be handled without making the description belong to one coding agent.

The runtime details are worth reading too:

- **State has an owner.** In the Cloudflare setup, the harness runs inside a Durable Object and keeps conversations in its SQLite database. The transcript is not just a file in a disposable coding sandbox.
- **A shell is a separate dependency.** Tools that need files or commands open a session sandbox when needed. A process that only calls application tools need not start one.
- **Recovery has limits.** Pi stores steps and completed tool results. After an interruption, an unfinished tool call runs again only if the tool declares replay safe. A request identifier is not a reason to assume every external action is safe to repeat.
- **Swapping is not migration.** The tutorial explicitly leaves existing Pi sessions in Pi's storage. The OpenCode harness starts with no sessions. Keeping the process definition does not move its history.

These are descriptions from Alchemy's docs, not results from my own deployment or a claim that the two harnesses behave identically. They give me specific questions to ask. Where is the state? What survives a restart? What might run twice? What would I lose by changing the harness?

I do not want to implement a coding agent from scratch. I want those questions to have answers.

## Pirsig’s lesson is attention

_Zen and the Art of Motorcycle Maintenance_ is useful here, but not because an agent is literally a motorcycle. Pirsig gives a way to think about the relationship between technical competence and lived experience.

The classical view of an agent is easy to recognize: prompts, schemas, permissions, retries, durable state, logs, evals, and tests. I want all of that. An agent that cannot show its work, tolerate a restart, or distinguish a fact from a guess is not trustworthy merely because it is charming.

But the romantic view is equally necessary. Does the daily briefing orient me, or merely add another thing to read? Does an inbox agent help me recognize commitments and themes, or only produce a cleaner inbox? Does a household automation remove friction, or does it turn a conversation into an optimization problem?

Technical correctness is not the same as quality. A system can execute every step correctly and still act at the wrong time, optimize the wrong proxy, or make life feel more surveilled and brittle. Conversely, a warm and magical interface can conceal uncertainty and encourage trust it has not earned.

For example, suppose a daily briefing keeps reminding me about a decision I already made. This is a hypothetical, not a report of a particular failure. The model may have summarized its inputs correctly. The stale input is the problem.

Making the prompt more emphatic about being helpful won't fix that. I need to find which source owns the decision, record that it is settled, and check the next briefing. I also need to check that an unresolved decision still appears. Otherwise I may have silenced the symptom by hiding everything.

That is a small maintenance loop. Notice a mismatch, trace it to a rule or input, and change one thing. Check both the failure and a case that should keep working. The useful result is less repeated thinking, not a more impressive agent.

## The trap on the other side

There is an obvious failure mode in this philosophy: building can become avoidance.

A self-maintained agent can be a beautiful machine that never improves anything important. It is easy to keep adding tools, models, abstractions, dashboards, and clever orchestration because each improvement feels like progress. But a well-tuned system that solves an invented problem is still a distraction. Ownership does not sanctify a workflow.

[Witcheer's post about Hermes profiles](https://x.com/witcheer/status/2129991830377021673) offers a useful rule of thumb: start with one profile and separate skills. Split when credentials, models, or privacy requirements diverge, not just because the next task has a different topic. Each profile adds another configuration, memory, set of skills, and schedule to maintain.

The [Hermes profile guide](https://hermes-agent.nousresearch.com/docs/user-guide/profiles) makes the limit explicit: profiles are not sandboxes. By default, a new profile shares the default profile's logins. Creating one with `--no-credentials` avoids copying keys, logins, and model selection, but it does not create a filesystem boundary. On the local terminal backend, tools still have the OS user's access. Naming one profile “private” does not stop another profile's shell from reading its files. That boundary needs enforced isolation, not another instruction to the model.

That is why I do not want to begin by building infrastructure. The managed staging ground is a safeguard against that impulse. It lets me test the value of a behavior before I commit to its machinery. A workflow should graduate because it has earned maintenance, not because I am eager to maintain it.

The question is not: _Can this become an agent?_

It is: _What human capacity will this protect or improve, and is an agent the smallest honest way to do it?_

Sometimes the correct answer is a reminder, a checklist, a script, or a conversation. Sometimes a managed chat is enough. Sometimes the enduring value lies in making the workflow explicit and owning its operation. The point is to preserve that judgment rather than bury it inside the most autonomous-looking system available.

## The real agent under maintenance

When I maintain an agent, I am maintaining more than its code.

I am deciding what deserves my attention, what can happen without me, where another person should remain in the loop, and which kinds of evidence I need before I trust a result. A schedule encodes a belief about when interruption is warranted. A permission boundary encodes a belief about responsibility. An evaluation encodes a belief about what good looks like.

That is why I do not want agents that simply remove me from the process. I want agents that remove needless reconstruction, repeated lookup, and mechanical follow-through while leaving me more able to see the decisions that remain.

The best agent is not the one that feels finished. It is the one whose maintenance keeps bringing me back into contact with the reality it serves.

I am happy to outsource the engine. I still want to know why it is running.

:::note{title="Hatchery: sources and next pass" collapsible="true" collapsed="true"}

### Sources checked for this revision

- [threepointone, December 4, 2026](https://x.com/threepointone/status/2128789812606075139): the CMA remark and direct link to the [Managed Agents overview](https://platform.claude.com/docs/en/managed-agents/overview). This is about Claude Managed Agents, not Claude Code supervising other agents.
- [Quoted Claude Developers announcement, December 3, 2026](https://x.com/ClaudeDevs/status/2128621163396088106): Terraform public beta. Its 20-second video illustrates creating a workspace, member, and triage agent in one apply. That is a product demonstration, not an independent deployment test. The [provider documentation](https://registry.terraform.io/providers/anthropics/anthropic/latest/docs) confirms the resource types and state-security caveat.
- [Alchemy AI overview](https://alchemy.run/ai/), [Pi harness](https://alchemy.run/ai/pi/), [OpenCode harness](https://alchemy.run/ai/opencode/), and [tutorial part 4](https://alchemy.run/ai/tutorial/part-4/): checked December 4, 2026. The harness-swap example and session-history caveat come from the tutorial; recovery details above are specific to Pi, not a guarantee about every harness.
- [Witcheer, December 7, 2026](https://x.com/witcheer/status/2129991830377021673), and its linked [Hermes profiles guide](https://hermes-agent.nousresearch.com/docs/user-guide/profiles): checked December 7, 2026. The one-profile starting point is the author's advice, not a measured comparison. The guide confirms separate profile state, credential-sharing defaults, `--no-credentials`, and the lack of a filesystem sandbox on the local backend. Do not infer a security boundary from a profile name or prompt.

### Earlier material and editorial work

This expands the July draft in place, preserving its post ID and original date. The [unfinished-post inventory](https://ampcode.com/threads/T-01a02fa2-6951-7469-ad2f-a7d513b9fd34) identified repeated claims, product-link checks, Pirsig framing, and a voice pass as remaining work. The [Blog Hatchery voice work](https://ampcode.com/threads/T-01a23846-eeac-75b8-95dc-1d7e22b5d32b) favors concrete friction and sourced experience over invented anecdotes. No separate origin conversation for the July draft was found.

- Replace the hypothetical briefing with one documented personal maintenance story if there is a suitable example to publish. Do not turn this placeholder into a claimed experience.
- Trim the remaining repetition about ownership and attention. Read it aloud against published posts before calling the voice finished.
- Treat the Pirsig section as an interpretation, not a quotation or a claim about agents made by Pirsig. Add a precise book reference if the final version leans further on his philosophy.
- Flue, Eve, the Eve workshop, and Harrison Chase's post were sources in the earlier draft. Recheck any retained product claims and attribution before publication; the new harness research does not verify them.
- Choose the actual publication date, remove the hatchery notes and outline, and only then change `draft: true`.

:::
