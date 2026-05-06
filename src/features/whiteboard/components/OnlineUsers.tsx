"use client";

type OnlineUser = {
  socketId: string;
  userId: string;
  userName: string;
};

type Props = {
  users: OnlineUser[];
  currentUserId: string;
};

const PALETTE = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-orange-500",
  "bg-pink-500",
  "bg-teal-500",
  "bg-rose-500",
  "bg-indigo-500",
];

function colorFor(userId: string) {
  let h = 0;
  for (let i = 0; i < userId.length; i++) h = userId.charCodeAt(i) + ((h << 5) - h);
  return PALETTE[Math.abs(h) % PALETTE.length];
}

const MAX_VISIBLE = 5;

export function OnlineUsers({ users, currentUserId }: Props) {
  const visible = users.slice(0, MAX_VISIBLE);
  const overflow = users.length - MAX_VISIBLE;

  return (
    <div className="flex items-center gap-2">
      <div className="flex -space-x-2">
        {visible.map((user) => {
          const isMe = user.userId === currentUserId;
          return (
            <div
              key={user.socketId}
              title={`${user.userName}${isMe ? "（あなた）" : ""}`}
              className={[
                "w-8 h-8 rounded-full flex items-center justify-center",
                "text-white text-xs font-bold select-none cursor-default",
                "ring-2 transition-transform hover:scale-110 hover:z-10 relative",
                colorFor(user.userId),
                isMe ? "ring-blue-300" : "ring-white",
              ].join(" ")}
            >
              {user.userName?.[0]?.toUpperCase() ?? "?"}
            </div>
          );
        })}
        {overflow > 0 && (
          <div
            title={`他 ${overflow} 人`}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-gray-400 text-white text-xs font-bold ring-2 ring-white select-none cursor-default"
          >
            +{overflow}
          </div>
        )}
      </div>
      <span className="text-sm text-muted-foreground">
        {users.length} 人が編集中
      </span>
    </div>
  );
}
