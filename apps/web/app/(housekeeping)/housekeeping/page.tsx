import { connectDb, HousekeepingTask } from "@atithira/database";
import { getActiveHotel } from "@/lib/hotel";

interface Task {
  _id: string;
  taskNumber: string;
  taskType: string;
  status: string;
  priority: string;
  description?: string;
  dueDate?: string;
  room?: { roomNumber: string };
}

export default async function HousekeepingPage() {
  const hotel = await getActiveHotel();
  await connectDb();
  const tasks = hotel
    ? await HousekeepingTask.find({ hotel: hotel._id })
        .populate({ path: "room", select: "roomNumber" })
        .sort({ dueDate: 1 })
        .lean<Task[]>()
        .exec()
    : [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Housekeeping</h1>
          <p className="page-subtitle">{tasks.length} tasks</p>
        </div>
      </div>
      <div className="card !p-0 overflow-hidden">
        <table className="tbl">
          <thead><tr><th>Task</th><th>Type</th><th>Room</th><th>Priority</th><th>Status</th><th>Due</th></tr></thead>
          <tbody>
            {tasks.map((t) => (
              <tr key={String(t._id)}>
                <td className="font-mono text-xs text-slate-500">{t.taskNumber}</td>
                <td className="capitalize">{t.taskType}</td>
                <td>{t.room?.roomNumber ?? "—"}</td>
                <td>
                  <span className={t.priority === "urgent" ? "tag-rose" : t.priority === "high" ? "tag-amber" : "tag"}>
                    {t.priority}
                  </span>
                </td>
                <td><span className={t.status === "completed" ? "tag-emerald" : "tag-blue"}>{t.status.replace(/_/g, " ")}</span></td>
                <td className="text-xs text-slate-500">{t.dueDate ? new Date(t.dueDate).toLocaleString("en-IN") : "—"}</td>
              </tr>
            ))}
            {tasks.length === 0 && <tr><td colSpan={6} className="py-12 text-center text-sm text-slate-500">No housekeeping tasks.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
