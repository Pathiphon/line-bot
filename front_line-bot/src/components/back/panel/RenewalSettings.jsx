import React, { useEffect, useState } from "react";
import { Button, Input, message } from "antd";
import apiauth from "../../../config/apiauth";
import { useCopy } from "../../../ui/copy";
import { Panel } from "../../../ui/AppShell";
import { lineUrl } from "../../front/useContactUrl";

export default function RenewalSettings() {
  const { c } = useCopy();
  const [form, setForm] = useState({ renewal_instructions: "", contact_line_id: "" });
  const [saved, setSaved] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiauth
      .get("api/subscription/settings")
      .then((res) => {
        setForm(res.data);
        setSaved(res.data);
      })
      .catch(() => message.error(c("error_generic")));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const dirty = saved && JSON.stringify(saved) !== JSON.stringify(form);
  const contactUrl = lineUrl(form.contact_line_id);
  const shownUrl = (() => {
    const bare = contactUrl.replace(/^https?:\/\//, "");
    try {
      return decodeURIComponent(bare);
    } catch (e) {
      return bare;
    }
  })();

  const save = async () => {
    setBusy(true);
    try {
      const res = await apiauth.put("api/subscription/settings", form);
      setForm(res.data);
      setSaved(res.data);
      message.success(c("saved"));
    } catch (e) {
      message.error(c("error_generic"));
    }
    setBusy(false);
  };

  return (
    <div className="lb-grid-main">
      <div className="lb-stack">
        <Panel title={c("renewal_instructions")} sub={c("settings_pay_sub")}>
          <Input.TextArea
            aria-label={c("renewal_instructions")}
            value={form.renewal_instructions}
            onChange={set("renewal_instructions")}
            autoSize={{ minRows: 5, maxRows: 12 }}
            maxLength={4000}
            placeholder={c("renewal_instructions_ph")}
          />
        </Panel>

        <Panel title={c("settings_contact_title")} sub={c("settings_contact_sub")}>
          <label className="lb-field lb-field-line">
            <span>{c("contact_line")}</span>
            <Input
              value={form.contact_line_id}
              onChange={set("contact_line_id")}
              maxLength={200}
              placeholder="@yourbot"
              spellCheck={false}
              autoCapitalize="off"
            />
            <small className="lb-hint">{c("contact_line_hint")}</small>
          </label>
          <p className="lb-contact-link">
            {contactUrl ? (
              <>
                <span>{c("contact_line_opens")}</span>
                <a href={contactUrl} target="_blank" rel="noopener noreferrer">
                  {shownUrl}
                </a>
              </>
            ) : (
              <span>{c("contact_line_empty")}</span>
            )}
          </p>
        </Panel>

        <div>
          <Button type="primary" onClick={save} loading={busy} disabled={!dirty}>
            {c("save")}
          </Button>
        </div>
      </div>

      <Panel title={c("preview")}>
        <div className="lb-preview-card">
          <h3>{c("how_to_renew")}</h3>
          <p className="lb-preline">{form.renewal_instructions || c("renew_steps_default")}</p>
          {form.contact_line_id && (
            <div className="lb-copy-row">
              <div>
                <div className="lb-muted" style={{ fontSize: 12 }}>{c("contact_line")}</div>
                <div className="num" style={{ fontWeight: 600 }}>{form.contact_line_id}</div>
              </div>
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}
