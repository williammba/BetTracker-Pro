import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Allowed origins for CORS
const ALLOWED_ORIGINS = [
  "https://betrackerpro.lovable.app",
  "https://id-preview--4f9002ca-4f68-4415-bfce-cf5369933832.lovable.app",
  "http://localhost:5173",
  "http://localhost:8080",
];

// Helper to get CORS headers with origin validation
const getCorsHeaders = (origin: string | null) => {
  const allowedOrigin = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };
};

// Map internal errors to safe user-facing messages
const getSafeErrorMessage = (error: Error): string => {
  const message = error.message.toLowerCase();
  if (message.includes("authorization") || message.includes("unauthorized")) {
    return "Authentication required";
  }
  if (message.includes("api_key") || message.includes("configured")) {
    return "Service temporarily unavailable";
  }
  if (message.includes("invalid request data")) {
    return "Invalid request format";
  }
  if (message.includes("email")) {
    return "Unable to send email";
  }
  return "Unable to process request";
};

// Validation schemas
const BetSchema = z.object({
  id: z.string().uuid(),
  bet_date: z.string().min(1).max(20),
  match_name: z.string().min(1).max(500),
  sport: z.string().min(1).max(100),
  selection: z.string().min(1).max(500),
  odds_taken: z.number().min(1),
  units: z.number().min(0),
  result: z.enum(["WIN", "LOSS", "PUSH", "PENDING"]),
  profit: z.number(),
});

const ExportRequestSchema = z.object({
  bets: z.array(BetSchema).max(10000),
  currency: z.string().max(10),
  language: z.enum(["en", "fr"]),
});

type Bet = z.infer<typeof BetSchema>;

const handler = async (req: Request): Promise<Response> => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Missing authorization header");
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: { headers: { Authorization: authHeader } },
      }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      throw new Error("Unauthorized");
    }

    // Parse and validate request data
    const requestData = await req.json();
    const parseResult = ExportRequestSchema.safeParse(requestData);
    
    if (!parseResult.success) {
      throw new Error("Invalid request data: " + parseResult.error.issues.map(i => i.message).join(", "));
    }
    
    const { bets, currency, language } = parseResult.data;

    // Use authenticated user's email - never accept user-supplied email
    const email = user.email;
    if (!email) {
      throw new Error("User email not available");
    }

    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY not configured");
    }

    const isFrench = language === "fr";
    const currencyDisplay = currency === "XAF" || currency === "XOF" ? "FCFA" : currency;

    // Generate CSV content
    const csvHeaders = isFrench
      ? "Date,Match,Sport,Sélection,Cote,Mise,Résultat,Profit"
      : "Date,Match,Sport,Selection,Odds,Stake,Result,Profit";

    const csvRows = bets.map((bet) =>
      [
        bet.bet_date,
        `"${bet.match_name.replace(/"/g, '""')}"`,
        bet.sport,
        `"${bet.selection.replace(/"/g, '""')}"`,
        bet.odds_taken.toFixed(2),
        `${bet.units.toFixed(2)} ${currencyDisplay}`,
        bet.result,
        `${bet.profit >= 0 ? "+" : ""}${bet.profit.toFixed(2)} ${currencyDisplay}`,
      ].join(",")
    );

    const csvContent = [csvHeaders, ...csvRows].join("\n");
    const base64Csv = btoa(unescape(encodeURIComponent(csvContent)));

    // Calculate summary stats
    const totalBets = bets.length;
    const wins = bets.filter((b) => b.result === "WIN").length;
    const losses = bets.filter((b) => b.result === "LOSS").length;
    const totalProfit = bets.reduce((sum, b) => sum + b.profit, 0);
    const winRate = totalBets > 0 ? ((wins / (wins + losses)) * 100).toFixed(1) : "0";

    const subject = isFrench
      ? `📊 Export de votre historique de paris - ${new Date().toLocaleDateString("fr-FR")}`
      : `📊 Your Betting History Export - ${new Date().toLocaleDateString("en-US")}`;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .stats { display: flex; justify-content: space-around; margin: 20px 0; flex-wrap: wrap; gap: 10px; }
          .stat { text-align: center; padding: 15px; background: white; border-radius: 8px; min-width: 100px; }
          .stat-value { font-size: 24px; font-weight: bold; color: #667eea; }
          .stat-label { font-size: 12px; color: #666; }
          .profit-positive { color: #10b981; }
          .profit-negative { color: #ef4444; }
          .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎯 BetTracker Pro</h1>
            <p>${isFrench ? "Export de votre historique" : "Your History Export"}</p>
          </div>
          <div class="content">
            <h2>${isFrench ? "Résumé de vos paris" : "Your Betting Summary"}</h2>
            <div class="stats">
              <div class="stat">
                <div class="stat-value">${totalBets}</div>
                <div class="stat-label">${isFrench ? "Total paris" : "Total Bets"}</div>
              </div>
              <div class="stat">
                <div class="stat-value">${winRate}%</div>
                <div class="stat-label">${isFrench ? "Taux de réussite" : "Win Rate"}</div>
              </div>
              <div class="stat">
                <div class="stat-value ${totalProfit >= 0 ? "profit-positive" : "profit-negative"}">
                  ${totalProfit >= 0 ? "+" : ""}${totalProfit.toFixed(2)}
                </div>
                <div class="stat-label">${isFrench ? "Profit" : "Profit"} (${currencyDisplay})</div>
              </div>
            </div>
            <p>${isFrench
              ? "Vous trouverez en pièce jointe le fichier CSV contenant l'intégralité de votre historique de paris."
              : "Please find attached the CSV file containing your complete betting history."
            }</p>
            <p><strong>${isFrench ? "Détails" : "Details"}:</strong></p>
            <ul>
              <li>✅ ${isFrench ? "Victoires" : "Wins"}: ${wins}</li>
              <li>❌ ${isFrench ? "Défaites" : "Losses"}: ${losses}</li>
              <li>➖ ${isFrench ? "Nuls" : "Pushes"}: ${bets.filter((b) => b.result === "PUSH").length}</li>
              <li>⏳ ${isFrench ? "En attente" : "Pending"}: ${bets.filter((b) => b.result === "PENDING").length}</li>
            </ul>
          </div>
          <div class="footer">
            <p>${isFrench
              ? "Cet email a été envoyé automatiquement par BetTracker Pro."
              : "This email was automatically sent by BetTracker Pro."
            }</p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Send email using Resend API directly
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "BetTracker Pro <onboarding@resend.dev>",
        to: [email],
        subject,
        html: htmlContent,
        attachments: [
          {
            filename: `betting-history-${new Date().toISOString().split("T")[0]}.csv`,
            content: base64Csv,
          },
        ],
      }),
    });

    if (!resendResponse.ok) {
      const errorData = await resendResponse.text();
      console.error("Resend API error:", errorData);
      throw new Error(`Failed to send email: ${errorData}`);
    }

    const emailResult = await resendResponse.json();
    console.log("History email sent successfully:", emailResult);

    return new Response(JSON.stringify({ success: true, id: emailResult.id }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: unknown) {
    // Log full error details server-side for debugging
    console.error("Error in send-history-email function:", error);
    
    // Return safe, sanitized error message to client
    const safeMessage = error instanceof Error ? getSafeErrorMessage(error) : "Unable to process request";
    return new Response(
      JSON.stringify({ error: safeMessage }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
