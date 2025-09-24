import { Calendar, Home, Users, Activity, BarChart3, FileText } from "lucide-react";
import { useLocation } from "wouter";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from "@/components/ui/sidebar";

// Menu items
const items = [
  {
    title: "Dashboard",
    url: "/",
    icon: Home,
    description: "Court bookings and overview",
    testId: "nav-dashboard",
  },
  {
    title: "Open Play",
    url: "/open-play",
    icon: Activity,
    description: "Manage open play sessions",
    testId: "nav-open-play",
  },
  {
    title: "Court Assignment Screenplay",
    url: "/court-assignment-screenplay",
    icon: FileText,
    description: "View court assignment screenplay",
    testId: "nav-court-assignment-screenplay",
  },
  {
    title: "User Management",
    url: "/users",
    icon: Users,
    description: "Manage system users",
    testId: "nav-user-management",
  },
];

export function AppSidebar() {
  const [location, setLocation] = useLocation();

  return (
    <Sidebar>
      <SidebarContent>
        {/* Brand section */}
        <SidebarGroup>
          <SidebarGroupLabel className="flex items-center gap-2 px-2 py-4 text-lg font-semibold">
            <Calendar className="h-6 w-6 text-primary" />
            Court Manager
          </SidebarGroupLabel>
        </SidebarGroup>

        {/* Navigation */}
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const isActive = location === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton 
                      asChild 
                      isActive={isActive}
                      data-testid={item.testId}
                    >
                      <button
                        onClick={() => setLocation(item.url)}
                        className="w-full"
                      >
                        <item.icon className="h-4 w-4" />
                        <div className="flex flex-col items-start">
                          <span className="font-medium">{item.title}</span>
                          <span className="text-xs text-muted-foreground">
                            {item.description}
                          </span>
                        </div>
                      </button>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter>
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild>
                <div className="flex items-center gap-2 px-2 py-1">
                  <BarChart3 className="h-4 w-4 text-green-500" />
                  <div className="flex flex-col items-start">
                    <span className="text-sm font-medium">System Status</span>
                    <span className="text-xs text-muted-foreground">
                      All systems operational
                    </span>
                  </div>
                </div>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarFooter>
    </Sidebar>
  );
}