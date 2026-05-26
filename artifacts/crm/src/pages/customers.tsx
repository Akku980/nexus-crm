import { useState } from "react";
import { Link } from "wouter";
import { useListCustomers, getListCustomersQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, Building, MapPin, Mail, Phone } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function Customers() {
  const [search, setSearch] = useState("");
  const { data, isLoading } = useListCustomers({ search, limit: 50 });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Customers</h1>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search customers..." 
              className="pl-8" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Customer
          </Button>
        </div>
      </div>

      <Card>
        <div className="divide-y">
          {isLoading ? (
            [1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="p-4 flex items-center justify-between">
                <div className="space-y-2 flex-1"><Skeleton className="h-5 w-1/4" /><Skeleton className="h-4 w-1/3" /></div>
              </div>
            ))
          ) : data?.data && data.data.length > 0 ? (
            data.data.map((customer) => (
              <Link key={customer.id} href={`/customers/${customer.id}`}>
                <a className="block p-4 hover:bg-muted/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-lg">{customer.name}</span>
                        <Badge variant={customer.status === 'active' ? 'default' : 'secondary'} className="text-xs">
                          {customer.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        {customer.company && (
                          <div className="flex items-center gap-1"><Building className="h-3.5 w-3.5" />{customer.company}</div>
                        )}
                        <div className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{customer.email}</div>
                        {customer.phone && (
                          <div className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{customer.phone}</div>
                        )}
                      </div>
                    </div>
                    {customer.location && (
                      <div className="text-sm text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-4 w-4" /> {customer.location}
                      </div>
                    )}
                  </div>
                </a>
              </Link>
            ))
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              No customers found.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
