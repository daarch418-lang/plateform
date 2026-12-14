import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { ROLES, STAFF_ROLES, PERMISSIONS } from "@/lib/rbac";
import { PageTitle, Panel } from "@/components/dash/ui";
import { date } from "@/lib/format";
import { changeRole, setUserDisabled, resetMfa } from "../_actions/people";
import { InviteForm } from "./Form";

export default async function Employees() {
  const { user: me } = await requireStaff("employees.manage");
  const staff = await db.user.findMany({ where: { role: { not: "CUSTOMER" } }, orderBy: { createdAt: "asc" }, include: { employee: true } });
  const grantable = STAFF_ROLES.filter((r) => r !== "SUPER_ADMIN" || me.role === "SUPER_ADMIN");
  return (
    <>
      <PageTitle title="Employees" sub="Staff accounts, roles and access. Two-step verification is mandatory for all staff." />
      <div className="table-wrap"><table className="table">
        <thead><tr><th>Name</th><th>Title</th><th>Email</th><th>Role</th><th>MFA</th><th>Last sign-in</th><th>Status</th><th></th></tr></thead>
        <tbody>{staff.map((u) => (
          <tr key={u.id}>
            <td className="font-semibold">{u.name}</td><td>{u.employee?.title}<span className="block text-[12px] text-mute">{u.employee?.department}</span></td><td>{u.email}</td>
            <td>{u.id === me.id || (u.role === "SUPER_ADMIN" && me.role !== "SUPER_ADMIN") ? ROLES[u.role].name : (
              <form action={changeRole} className="flex gap-1"><input type="hidden" name="id" value={u.id} /><select name="role" defaultValue={u.role} className="input h-8 text-[12px] w-auto">{grantable.map((r) => <option key={r} value={r}>{ROLES[r].name}</option>)}</select><button className="btn-outline-dark btn-sm h-8">Set</button></form>)}</td>
            <td>{u.mfaEnabled ? "On" : <span className="text-red-700">Not set up</span>}</td><td>{date(u.lastLoginAt)}</td><td>{u.disabledAt ? "Disabled" : "Active"}</td>
            <td>{u.id !== me.id && !(u.role === "SUPER_ADMIN" && me.role !== "SUPER_ADMIN") && <form action={setUserDisabled}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="disable" value={u.disabledAt ? "0" : "1"} /><input type="hidden" name="reason" value="staff-admin" /><button className="btn-outline-dark btn-sm">{u.disabledAt ? "Enable" : "Disable"}</button></form>}
              {me.role === "SUPER_ADMIN" && u.id !== me.id && u.mfaEnabled && <form action={resetMfa} className="mt-1"><input type="hidden" name="id" value={u.id} /><button className="btn-outline-dark btn-sm" title="Use only after verifying identity in person or by phone">Reset MFA</button></form>}</td>
          </tr>
        ))}</tbody>
      </table></div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Invite an employee"><InviteForm roles={grantable.map((r) => ({ key: r, name: ROLES[r].name }))} /></Panel>
        <Panel title="Role permissions">
          <div className="overflow-x-auto"><table className="w-full text-[12px]">
            <thead><tr><th className="text-left pb-2">Permission</th>{STAFF_ROLES.map((r) => <th key={r} className="px-1 pb-2 font-semibold" title={ROLES[r].name}>{ROLES[r].name.split(" ").map((w) => w[0]).join("")}</th>)}</tr></thead>
            <tbody>{Object.entries(PERMISSIONS).map(([k, d]) => <tr key={k} className="border-t border-ink/5"><td className="py-1.5 pr-2" title={k}>{d}</td>{STAFF_ROLES.map((r) => <td key={r} className="text-center">{ROLES[r].permissions.includes(k as never) ? "●" : ""}</td>)}</tr>)}</tbody>
          </table></div>
        </Panel>
      </div>
    </>
  );
}
