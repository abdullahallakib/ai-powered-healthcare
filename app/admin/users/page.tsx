import type { Metadata } from "next";
import { connectDB } from "@/lib/db/connect";
import { User } from "@/lib/models/User";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Users } from "lucide-react";
export const dynamic = "force-dynamic";


export const metadata: Metadata = { title: "Admin — Users" };

export default async function AdminUsersPage() {
  await connectDB();
  const users = JSON.parse(JSON.stringify(await User.find().sort({ createdAt: -1 }).lean()));

  if (users.length === 0) {
    return <EmptyState icon={Users} title="No users yet" />;
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Joined</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u: { _id: string; name: string; email: string; role: string; phone?: string; createdAt: string }) => (
            <TableRow key={u._id}>
              <TableCell className="font-medium">{u.name}</TableCell>
              <TableCell className="text-muted-foreground">{u.email}</TableCell>
              <TableCell>
                <Badge variant="outline">{u.role}</Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">{u.phone || "—"}</TableCell>
              <TableCell className="text-muted-foreground">
                {new Date(u.createdAt).toLocaleDateString()}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
