import { Tabs, TabsSurface, TabsList, TabsTab, TabsPanel } from '@/registry/ui/tabs';

export default function TabsWithSurface() {
  return (
    <Tabs defaultValue="overview">
      <TabsSurface>
        <TabsList>
          <TabsTab value="overview">Overview</TabsTab>
          <TabsTab value="analytics">Analytics</TabsTab>
          <TabsTab value="reports">Reports</TabsTab>
        </TabsList>
      </TabsSurface>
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
