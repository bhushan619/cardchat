import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Smartphone, Monitor, Globe, ExternalLink } from "lucide-react";
import Logo from "@/components/Logo";

export default function Index() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center max-w-lg px-6 space-y-8">
        <Logo className="w-20 h-20 mx-auto" />
        <div>
          <h1 className="font-heading text-4xl font-bold mb-3">CardChat</h1>
          <p className="text-muted-foreground">Gift card trading platform — interactive UI prototype</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Button
            size="lg"
            className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 h-12 px-6"
            asChild
          >
            <Link to="/customer"><Smartphone className="w-5 h-5" /> Customer App V1</Link>
          </Button>
          <Button size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 h-12 px-6" asChild>
            <Link to="/customer/auth-v2?step=splash"><Smartphone className="w-5 h-5" /> Customer App V2</Link>
          </Button>
          <Button size="lg" variant="outline" className="gap-2 h-12 px-6" asChild>
            <Link to="/admin/login"><Monitor className="w-5 h-5" /> Admin Panel</Link>
          </Button>
          <Button size="lg" variant="outline" className="gap-2 h-12 px-6" asChild>
            <Link to="/landing"><Globe className="w-5 h-5" /> Website</Link>
          </Button>
        </div>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">V1: original experience · V2: new selling flow, Me and leaderboard</p>
          <p className="text-sm">
            <Link to="/customer/auth-v2" className="font-medium text-accent underline-offset-4 hover:underline">Open the V2 sign-up and sign-in flow</Link>
          </p>
          <a href="https://www.figma.com/proto/NW5jMjIr8Zl0SQDBAOTg3G/CardChat-%E2%80%94--2.0?node-id=386-10777&p=f&t=3r5g7802IOyH6C0X-1&scaling=min-zoom&content-scaling=fixed&page-id=386%3A10258&starting-point-node-id=386%3A10260&show-proto-sidebar=1" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-accent underline underline-offset-4">
            CardChat 2.0 · Figma prototype <ExternalLink className="h-4 w-4" />
          </a>
        </div>
        <p className="text-xs text-muted-foreground">All screens use mock data · No backend connected</p>
      </div>
    </div>
  );
}
