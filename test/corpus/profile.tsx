interface Member {
  name: string;
  role: string;
  photo: string | null;
  online: boolean;
}

export function Profile({ member, loading }: { member: Member; loading: boolean }) {
  if (loading) {
    return (
      <div className="flex gap-3" aria-busy="true">
        <div className="size-10 animate-pulse rounded-full bg-slate-200" />
        <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
      </div>
    );
  }
  return (
    <article className="flex items-center gap-3">
      {member.photo ? (
        <img src={member.photo} alt="" className="size-10 rounded-full" />
      ) : (
        <div className="flex size-10 items-center justify-center rounded-full bg-slate-200">{member.name[0]}</div>
      )}
      <div>
        <h3 className="font-medium">{member.name}</h3>
        <p className="text-sm text-slate-600">{member.role}</p>
      </div>
      <p className="ml-auto flex items-center gap-2 text-sm">
        <span aria-hidden="true" className={`size-2 rounded-full ${member.online ? "bg-green-600" : "bg-slate-400"}`} />
        {member.online ? "Online" : "Away"}
      </p>
    </article>
  );
}
