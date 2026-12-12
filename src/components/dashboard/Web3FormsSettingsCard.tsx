import React from 'react';
import { Check, ExternalLink, Mail } from 'lucide-react';
import type { SiteDocument } from '../../types/webixo';
import { isValidWeb3FormsKey } from '../../lib/webixo-logic';
import { Button, Input, Label } from '../ui/primitives';

interface Web3FormsSettingsCardProps {
  draft: SiteDocument;
  onChangeDraft: React.Dispatch<React.SetStateAction<SiteDocument>>;
}

export function Web3FormsSettingsCard({
  draft,
  onChangeDraft,
}: Web3FormsSettingsCardProps) {
  const key = draft.profile.web3formsAccessKey ?? '';
  const connected = isValidWeb3FormsKey(key);

  return (
    <div
      data-testid="web3forms-settings-card"
      className="border border-[#E4E4E7] rounded-xl bg-white p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4 text-[#18181B]" strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#18181B]">
              Web3Forms Email Delivery (Contact Form)
            </h2>
            <p className="text-xs text-[#71717A] mt-0.5">
              Connect a free Web3Forms Access Key so visitor contact form messages arrive directly in your email inbox.
            </p>
          </div>
        </div>

        <span
          className={`text-[11px] font-mono ${
            connected ? 'text-[#15803D]' : 'text-[#71717A]'
          }`}
        >
          {connected ? 'Connected · Email + Inbox' : 'Webixo Inbox only'}
        </span>
      </div>

      <div>
        <Label htmlFor="web3forms-access-key">Web3Forms Access Key</Label>
        <div className="flex gap-2">
          <Input
            id="web3forms-access-key"
            value={key}
            onChange={(e) =>
              onChangeDraft((prev) => ({
                ...prev,
                profile: {
                  ...prev.profile,
                  web3formsAccessKey: e.target.value.trim(),
                },
              }))
            }
            placeholder="e.g., 9f8e7d6c-5b4a-3210-fedc-ba9876543210"
            className="font-mono text-xs"
          />
          {key && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                onChangeDraft((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, web3formsAccessKey: '' },
                }))
              }
            >
              Clear
            </Button>
          )}
        </div>
        {key.length > 0 && !connected && (
          <p className="text-[11px] text-[#B45309] mt-1">
            Paste the full Access Key from your Web3Forms email (20–64 letters, numbers, and hyphens).
          </p>
        )}
        {connected && (
          <p className="text-[11px] text-[#15803D] mt-1 inline-flex items-center gap-1">
            <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Ready! Click Save draft or Publish updates to activate live email delivery.</span>
          </p>
        )}
      </div>

      {/* Short Clear Step-by-Step Setup Guide */}
      <div className="border-t border-[#E4E4E7] pt-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#18181B]">
            How to set up Web3Forms in 30 seconds (Free)
          </p>
          <a
            href="https://web3forms.com/#start"
            target="_blank"
            rel="noreferrer"
            className="text-xs font-medium text-[#18181B] underline underline-offset-4 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>Open web3forms.com</span>
            <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
          </a>
        </div>

        <ol className="space-y-1.5 text-xs text-[#52525B] list-decimal list-inside leading-relaxed">
          <li>
            Visit <span className="font-mono text-[#18181B]">web3forms.com</span> and click{' '}
            <strong className="font-medium text-[#18181B]">Create Your Access Key</strong> (no signup or password needed).
          </li>
          <li>
            Enter the <strong className="font-medium text-[#18181B]">email address</strong> where you want customer enquiries delivered.
          </li>
          <li>
            Check your inbox, copy the <strong className="font-medium text-[#18181B]">Access Key</strong>, and paste it above.
          </li>
          <li>
            Click <strong className="font-medium text-[#18181B]">Publish updates</strong> — every form submission on your site will now email you directly via Web3Forms and also appear in your Webixo Enquiry Inbox.
          </li>
        </ol>
      </div>
    </div>
  );
}
