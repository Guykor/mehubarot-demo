import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      console.log("No authorization header provided");
      return new Response(
        JSON.stringify({ error: "No authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create Supabase clients
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Client to verify the requesting user
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Get the requesting user
    const { data: { user: requestingUser }, error: userError } = await supabaseAuth.auth.getUser();
    if (userError || !requestingUser) {
      console.log("Failed to get requesting user:", userError?.message);
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Requesting user:", requestingUser.id);

    // Create admin client with service role
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Check if requesting user is an admin
    const { data: roleData, error: roleError } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", requestingUser.id)
      .eq("role", "admin")
      .single();

    if (roleError || !roleData) {
      console.log("User is not an admin:", roleError?.message);
      return new Response(
        JSON.stringify({ error: "Admin access required" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse request body
    const body = await req.json();
    const { action, userId, email } = body;
    console.log("Action:", action, "Target userId:", userId, "Email:", email);

    if (action === "list-users") {
      // Fetch ALL users with pagination
      let allUsers: any[] = [];
      let page = 1;
      const perPage = 1000;
      
      while (true) {
        const { data: usersPage, error: listError } = await supabaseAdmin.auth.admin.listUsers({
          page: page,
          perPage: perPage,
        });
        
        if (listError) {
          console.log("Failed to list users:", listError.message);
          return new Response(
            JSON.stringify({ error: "Failed to list users" }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        
        allUsers = allUsers.concat(usersPage.users);
        console.log(`Fetched page ${page}: ${usersPage.users.length} users (total: ${allUsers.length})`);
        
        // If we got less than perPage users, we've reached the end
        if (usersPage.users.length < perPage) {
          break;
        }
        page++;
      }

      // Get profiles to match with users
      const { data: profiles } = await supabaseAdmin
        .from("profiles")
        .select("user_id, full_name, email");

      const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || []);

      const usersWithProfiles = allUsers.map(user => ({
        id: user.id,
        email: user.email,
        created_at: user.created_at,
        last_sign_in_at: user.last_sign_in_at,
        full_name: profileMap.get(user.id)?.full_name || null,
      }));

      console.log("Returning", usersWithProfiles.length, "users");
      return new Response(
        JSON.stringify({ users: usersWithProfiles }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "set-password") {
      if (!userId || !body.newPassword) {
        return new Response(
          JSON.stringify({ error: "User ID and new password are required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Directly update the user's password
      const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
        userId,
        { password: body.newPassword }
      );

      if (updateError) {
        console.log("Failed to update password:", updateError.message);
        return new Response(
          JSON.stringify({ error: "Failed to update password: " + updateError.message }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      console.log("Password updated for user:", userId);
      return new Response(
        JSON.stringify({ success: true, message: "Password updated successfully" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "send-reset-email") {
      if (!email) {
        return new Response(
          JSON.stringify({ error: "Email is required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Get the origin from the request to build the redirect URL
      // Include ?recovery=1 to persist the recovery flag after token consumption
      const origin = req.headers.get("origin");
      const redirectTo = origin ? `${origin}/auth?recovery=1` : undefined;
      console.log("Redirect URL for password reset:", redirectTo);

      // Generate password reset link with redirect to /auth
      const { data, error: resetError } = await supabaseAdmin.auth.admin.generateLink({
        type: "recovery",
        email: email,
        options: redirectTo ? { redirectTo } : undefined,
      });

      if (resetError) {
        console.log("Failed to generate reset link:", resetError.message);
        return new Response(
          JSON.stringify({ error: "Failed to send reset email: " + resetError.message }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      console.log("Password reset link generated for:", email);
      
      // Return the reset link (in production, you'd email this to the user)
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: "Password reset link generated",
          // Include the link so admin can share it manually
          resetLink: data.properties?.action_link 
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Invalid action" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error in admin-reset-password:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
