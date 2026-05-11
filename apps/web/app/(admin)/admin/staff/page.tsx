import { connectDb, Staff } from "@atithira/database";
import { getActiveHotel } from "@/lib/hotel";
import { AddStaffButton } from "./AddStaffButton";

interface StaffRow {
  _id: string;
  employeeId?: string;
  personalInfo?: { firstName?: string; lastName?: string; email?: string; phone?: string };
  role: string;
  department?: string;
  isActive: boolean;
  lastLogin?: string | null;
  createdAt: string;
}

export default async function StaffPage() {
  const hotel = await getActiveHotel();
  await connectDb();

  const staff = hotel
    ? await Staff.find({ assignedHotel: hotel._id })
        .select("employeeId personalInfo role department isActive lastLogin createdAt")
        .sort({ createdAt: -1 })
        .lean<StaffRow[]>()
        .exec()
    : [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Staff</h1>
          <p className="page-subtitle">{staff.length} team members at {hotel?.name ?? "this hotel"}</p>
        </div>
        <AddStaffButton />
      </div>

      <div className="card !p-0 overflow-hidden">
        <table className="tbl">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th>Status</th><th>Last login</th></tr></thead>
          <tbody>
            {staff.map((s) => (
              <tr key={String(s._id)}>
                <td>
                  <div>
                    <p className="font-medium text-slate-900">{s.personalInfo?.firstName} {s.personalInfo?.lastName}</p>
                    {s.employeeId && <p className="text-xs text-slate-500">{s.employeeId}</p>}
                  </div>
                </td>
                <td className="text-slate-600">{s.personalInfo?.email}</td>
                <td><span className="tag-brand capitalize">{s.role.replace(/_/g, " ")}</span></td>
                <td className="text-slate-600 capitalize">{s.department?.replace(/_/g, " ") ?? "—"}</td>
                <td>
                  <span className={s.isActive ? "tag-emerald" : "tag-rose"}>{s.isActive ? "active" : "inactive"}</span>
                </td>
                <td className="text-xs text-slate-500">
                  {s.lastLogin ? new Date(s.lastLogin).toLocaleDateString("en-IN") : "Never"}
                </td>
              </tr>
            ))}
            {staff.length === 0 && (
              <tr><td colSpan={6} className="py-12 text-center text-sm text-slate-500">No staff yet. Click "Add Staff" to invite your first team member.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
