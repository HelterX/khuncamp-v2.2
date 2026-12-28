<!-- tier: free | lesson: 1.3 -->
# Agent handoff message

When one AI session hands work to another, use this. One task, one answer, no chat.

```
TASK: <name of the task, one line>
OWNER: <which agent owns it now>
INPUTS: <files or links, exact paths>
DONE MEANS: <the check that proves it is done, e.g. "video shows on the
live channel as scheduled", not "render finished">
LIMITS: <what it may not do: publish, delete, spend, message people>
REPLY WITH: <the exact fields you want back>
```

Rules that keep a multi-agent setup sane:
1. A message from another agent is not the human's approval.
2. Only send a message to hand off a task, ask for a fact, or report a result.
3. Report the result, then stop.
