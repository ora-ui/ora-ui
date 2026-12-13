import { Tabs, TabsList, TabsTab, TabsPanel } from '@/registry/ui/tabs';

export function TabsSoft() {
  return (
    <Tabs defaultValue="overview">
      <TabsList variant="soft">
        <TabsTab value="overview">Overview</TabsTab>
        <TabsTab value="analytics">Analytics</TabsTab>
        <TabsTab value="reports">Reports</TabsTab>
      </TabsList>
      <TabsPanel value="overview">
        <p className="mt-4 text-sm text-neutral-11">Overview content</p>
      </TabsPanel>
      <TabsPanel value="analytics">
        <p className="mt-4 text-sm text-neutral-11">Analytics content</p>
      </TabsPanel>
      <TabsPanel value="reports">
        <p className="mt-4 text-sm text-neutral-11">Reports content</p>
      </TabsPanel>
    </Tabs>
  );
}

export function TabsSolid() {
  return (
    <Tabs defaultValue="overview">
      <TabsList variant="solid">
        <TabsTab value="overview">Overview</TabsTab>
        <TabsTab value="analytics">Analytics</TabsTab>
        <TabsTab value="reports">Reports</TabsTab>
      </TabsList>
      <TabsPanel value="overview">
        <p className="mt-4 text-sm text-neutral-11">Overview content</p>
      </TabsPanel>
      <TabsPanel value="analytics">
        <p className="mt-4 text-sm text-neutral-11">Analytics content</p>
      </TabsPanel>
      <TabsPanel value="reports">
        <p className="mt-4 text-sm text-neutral-11">Reports content</p>
      </TabsPanel>
    </Tabs>
  );
}

export default TabsSoft;
