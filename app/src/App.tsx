import { useEffect, useState } from "react";

type Group = {
  id: string;
  name: string;
  members: string[];
  createdAt: string;
};

const STORAGE_KEY = "splitmate-groups-v1";

function loadGroups(): Group[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export default function App() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupName, setGroupName] = useState("");
  const [memberName, setMemberName] = useState("");
  const [members, setMembers] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    setGroups(loadGroups());
  }, []);

  function saveGroups(next: Group[]) {
    setGroups(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function addMember() {
    const name = memberName.trim();
    if (!name) {
      setError("Type a member name first.");
      return;
    }
    if (members.includes(name)) {
      setError("That member is already in the list.");
      return;
    }
    setMembers([...members, name]);
    setMemberName("");
    setError("");
  }

  function removeMember(name: string) {
    setMembers(members.filter((m) => m !== name));
  }

  function createGroup() {
    if (!groupName.trim()) {
      setError("Type a group name first.");
      return;
    }
    if (members.length < 2) {
      setError("Add at least 2 members to a group.");
      return;
    }
    const group: Group = {
      id: Date.now().toString(),
      name: groupName.trim(),
      members,
      createdAt: new Date().toLocaleDateString(),
    };
    saveGroups([group, ...groups]);
    setGroupName("");
    setMembers([]);
    setMemberName("");
    setError("");
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">SplitMate</h1>
        <p className="mt-1 text-slate-600">
          Make a group, add the people in it, and split expenses later.
        </p>
      </header>

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Create a group
        </h2>

        <label className="mt-4 block text-sm font-medium text-slate-700" htmlFor="group-name">
          Group name
        </label>
        <input
          id="group-name"
          className="mt-1 w-full rounded-md border border-slate-300 px-3"
          type="text"
          placeholder="Goa trip"
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
        />

        <label className="mt-4 block text-sm font-medium text-slate-700" htmlFor="member-name">
          Member name
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="member-name"
            className="w-full rounded-md border border-slate-300 px-3"
            type="text"
            placeholder="Ravi"
            value={memberName}
            onChange={(e) => setMemberName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addMember();
            }}
          />
          <button
            type="button"
            className="rounded-md bg-violet-600 px-4 font-medium text-white"
            onClick={addMember}
          >
            Add
          </button>
        </div>

        {members.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {members.map((m) => (
              <li
                key={m}
                className="flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-sm text-slate-800"
              >
                {m}
                <button
                  type="button"
                  aria-label={`Remove ${m}`}
                  className="rounded-full px-2 text-slate-600"
                  onClick={() => removeMember(m)}
                >
                  x
                </button>
              </li>
            ))}
          </ul>
        )}

        {error && (
          <p className="mt-3 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}

        <button
          type="button"
          className="mt-4 w-full rounded-md bg-blue-600 px-4 font-medium text-white"
          onClick={createGroup}
        >
          Create group
        </button>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Your groups</h2>
        {groups.length === 0 ? (
          <p className="mt-2 rounded-lg border border-slate-200 bg-white p-4 text-slate-600">
            No groups yet. Create your first group above.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {groups.map((g) => (
              <li
                key={g.id}
                className="rounded-lg border border-slate-200 bg-white p-4"
              >
                <h3 className="font-semibold text-slate-900">{g.name}</h3>
                <p className="mt-1 text-sm text-slate-600">
                  {g.members.length} members, {g.createdAt}
                </p>
                <p className="mt-2 text-sm text-slate-700">
                  {g.members.join(", ")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
