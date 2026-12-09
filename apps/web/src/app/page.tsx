import { TOOL_IDS } from '@docflow/core';

/** Phase 1 placeholder. The real design system and public site arrive in Phase 3. */
export default function HomePage() {
  return (
    <main style={{ maxWidth: 720, margin: '4rem auto', padding: '0 1rem' }}>
      <h1>DOCFLOW</h1>
      <p>Foundation build. Tools planned for the MVP:</p>
      <ul>
        {TOOL_IDS.map((id) => (
          <li key={id}>{id}</li>
        ))}
      </ul>
    </main>
  );
}
