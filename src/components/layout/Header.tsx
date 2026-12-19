import { Shield, FileText, Home, BookOpen, FilePlus } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SectionSwitch } from '@/components/layout/SectionSwitch';
import { useSectionInfo } from '@/hooks/use-section';

interface HeaderProps {
  onStartOver?: () => void;
  onShowDocs?: () => void;
  showStartOver?: boolean;
  currentStep?: string;
}

export function Header({ onStartOver, onShowDocs, showStartOver = false, currentStep }: HeaderProps) {
  // Inside the workspace the header switches between its two sections
  const sectionInfo = useSectionInfo();
  return (
    <header className="border-b bg-card shadow-card">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-hero text-white">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-heading font-bold text-foreground">Examazej</h1>
              <p className="text-sm text-muted-foreground">Multiple-Choice Exam Randomizer</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {sectionInfo && <SectionSwitch current={sectionInfo.section} />}

            <Button
              onClick={onShowDocs}
              variant={currentStep === 'docs' ? 'default' : 'outline'}
              size="sm"
              className="flex items-center gap-2"
            >
              <BookOpen className="h-4 w-4" />
              Documentation
            </Button>

            {showStartOver && onStartOver && (
              <Button 
                onClick={onStartOver}
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                {__DESKTOP__ ? <FilePlus className="h-4 w-4" /> : <Home className="h-4 w-4" />}
                {__DESKTOP__ ? 'New Exam' : 'Start Over'}
              </Button>
            )}

            <Card className="px-3 py-2 bg-accent/50 border-accent">
              <div className="flex items-center gap-2 text-accent-foreground">
                <Shield className="h-4 w-4" />
                <span className="text-xs font-medium">
                  100% Private & Local
                </span>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </header>
  );
}
