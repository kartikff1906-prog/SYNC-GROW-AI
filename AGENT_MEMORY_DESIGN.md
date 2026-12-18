# Central Brain 2.0 — agent memory contract

Seven specialist agents each have a separate persistent memory namespace in the local workspace database:

- Trend Research
- Content Analyst
- Script Writer
- Video Production
- SEO & Caption
- Publishing
- Performance Analyst

Each agent stores up to 30 recent notes and a run counter. The Central Brain stores up to 100 shared notes. On each run, an agent receives its own recent notes plus a bounded shared-memory summary. A completed task is summarized back into both memories.

Memory is not model training. It is retrieval-augmented context persisted locally. The agent does not rewrite its own executable code, install arbitrary tools, or self-modify. External facts need dated sources; performance analysis must use supplied analytics; publishing always requires explicit approval.

The app runs local daily public-source discovery only while it is open. It does not run while Windows is off or the application is closed.

## Graph workflow orchestration (v0.10.0)

The Central Brain now includes a dependency-free DAG engine. A workflow is a validated graph of registered agent nodes with explicit dependencies. Cycles, duplicate IDs, unknown dependencies, invalid tasks and oversized graphs are rejected before execution. Each node has a bounded retry policy, status, attempt count, timestamps, output and error. Workflow state is checkpointed to the local workspace after state transitions, and failed workflows can be resumed without rerunning successful nodes. A bounded task-memory ledger stores recent node summaries. The Central Brain page exposes a research → analysis → script workflow runner.

Workflow execution only invokes the configured AI text endpoint and writes local memory. It does not publish, schedule, send replies, install dependencies or execute generated code. PostgreSQL, Redis, pgvector and external graph frameworks are intentionally not added in this phase; the current local JSON workspace remains the compatibility-preserving persistence layer.
