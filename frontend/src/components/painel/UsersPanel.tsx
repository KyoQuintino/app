import { useAuth } from "@clerk/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiGet, apiPatch } from "@/lib/api";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface UsersResponse {
  roles: string[];
  users: { user_id: string; role: string; email?: string; env?: string }[];
}

export default function UsersPanel() {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["users"],
    queryFn: async () => apiGet<UsersResponse>("/users", (await getToken()) ?? undefined),
  });

  const setRole = useMutation({
    mutationFn: async ({ user_id, role }: { user_id: string; role: string }) =>
      apiPatch(`/users/${user_id}/role`, { role }, (await getToken()) ?? undefined),
    onSuccess: () => {
      toast.success("Papel atualizado.");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err) => toast.error("Não foi possível atualizar o papel.", { description: err instanceof Error ? err.message : undefined }),
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-heading text-xl font-semibold">Usuários</h2>
        <p className="text-sm text-muted-foreground">
          Pessoas que entraram na loja. O primeiro administrador é quem entra com um e-mail definido em
          ADMIN_EMAIL (Manage → Secrets) verificado.
        </p>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>E-mail</TableHead>
            <TableHead>Papel</TableHead>
            <TableHead>Ambiente</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(data?.users ?? []).map((u) => (
            <TableRow key={u.user_id} data-testid={`users-row-${u.user_id}`}>
              <TableCell>{u.email || u.user_id}</TableCell>
              <TableCell>
                <Select value={u.role} onValueChange={(v: string) => setRole.mutate({ user_id: u.user_id, role: v })}>
                  <SelectTrigger size="sm" className="w-36" data-testid={`users-role-select-${u.user_id}`}>
                    <SelectValue>{u.role}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(data?.roles ?? []).map((r) => (
                      <SelectItem key={r} value={r}>
                        {r === "admin" ? "Administrador" : "Leitor (membro)"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </TableCell>
              <TableCell>
                <Badge variant="secondary">{u.env ?? "preview"}</Badge>
              </TableCell>
            </TableRow>
          ))}
          {(data?.users ?? []).length === 0 ? (
            <TableRow>
              <TableCell colSpan={3} className="text-center text-sm text-muted-foreground" data-testid="users-empty">
                Nenhuma pessoa entrou ainda.
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
    </div>
  );
}
