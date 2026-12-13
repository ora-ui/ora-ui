import { Tabs, TabsList, TabsTab, TabsPanel } from '@/registry/ui/tabs';

export default function TabsHero() {
  return (
    <div className="w-72">
      <Tabs defaultValue="account">
        <TabsList>
          <TabsTab value="account">Account</TabsTab>
          <TabsTab value="security">Security</TabsTab>
          <TabsTab value="billing">Billing</TabsTab>
        </TabsList>
        <TabsPanel value="account">
          <div className="mt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-neutral-11">Name</span>
              <span>Alex Morgan</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-11">Email</span>
              <span>alex@example.com</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-11">Role</span>
              <span>Admin</span>
            </div>
          </div>
        </TabsPanel>
        <TabsPanel value="security">
          <div className="mt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-neutral-11">Password</span>
              <span>Updated 3 months ago</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-11">Two-factor auth</span>
              <span>Enabled</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-11">Active sessions</span>
              <span>2</span>
            </div>
          </div>
        </TabsPanel>
        <TabsPanel value="billing">
          <div className="mt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-neutral-11">Plan</span>
              <span>Pro</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-11">Next billing</span>
              <span>Jun 1, 2026</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-11">Amount</span>
              <span>$29/mo</span>
            </div>
          </div>
        </TabsPanel>
      </Tabs>
    </div>
  );
}
