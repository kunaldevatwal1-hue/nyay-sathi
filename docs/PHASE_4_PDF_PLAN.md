# Phase 4 Legal PDF Generation Plan (Not Approved/Not Implemented)

## Scope

Generate authorized Nyay Sathi legal/court documents only after approval. No PDF code is included in this phase.

## Proposed batches

1. **Requirements and provider/library review**
   - Select PDF renderer.
   - Review licenses, security, Unicode/Hindi support and server dependencies.
   - Define document types and approved templates.
2. **Schema migration**
   - Add document metadata/storage references through one incremental migration.
   - Do not store generated binary blobs unless justified.
3. **Storage and templates**
   - Add a storage abstraction.
   - Store templates separately from request data.
   - Sanitize data and filenames.
4. **Authorization**
   - Lawyer ownership middleware/repository checks.
   - Add audit records for create/download/delete.
5. **Generation**
   - Snapshot approved case/hearing/order fields.
   - Render server-side with bounded memory/time.
   - Clean temporary files.
6. **API and tests**
   - Create/list/download/delete only after route and ownership design approval.
   - Test Unicode, ownership, malformed input, cleanup and repeatability.

## Explicit non-goals

No frontend, RAG, WhatsApp, FastAPI, AI/agent, MCP or cloud infrastructure in Phase 4.

## Approval needed

Approve the document types, storage location, PDF library, template ownership and external download policy before implementation.
