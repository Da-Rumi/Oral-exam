"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Settings & Support</CardTitle>
          <CardDescription>If you encounter any problems, reach out using the contacts below.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm text-muted-foreground">Telegram</p>
            <p className="text-base font-medium">
              <a href="https://t.me/kingo700" target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                @kingo700
              </a>
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">GitHub</p>
            <p className="text-base font-medium">
              <a href="https://github.com/Da-Rumi" target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                github.com/Da-Rumi
              </a>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
