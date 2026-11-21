import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

const allowedTools = [
  "compress",
  "convert",
  "to-pdf",
  "from-pdf",
  "pixels",
  "kb",
  "webp",
  "jpg",
  "background",
];

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const tool_name = String(body.tool_name || "");

    if (!allowedTools.includes(tool_name)) {
      return NextResponse.json(
        { error: "Invalid tool name" },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("tool_usage")
      .insert([{ tool_name }]);

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Tool usage saved successfully",
    });
  } catch {
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}