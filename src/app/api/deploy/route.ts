import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

const STACK_MAP: Record<string, string> = {
  ecs: "TcoEcsStack",
  eks: "TcoEksStack",
  ec2: "TcoEc2Stack",
};

export async function POST(req: NextRequest) {
  const { action, targets } = await req.json();

  if (action === "deploy") {
    const stacks = targets
      .filter((t: string) => t in STACK_MAP)
      .map((t: string) => STACK_MAP[t])
      .join(" ");

    if (!stacks) {
      return NextResponse.json({ error: "No valid targets" }, { status: 400 });
    }

    try {
      // Run CDK deploy in background
      const cmd = `cd ${process.cwd()}/infra && npx cdk deploy ${stacks} --require-approval never --outputs-file ../deploy-outputs.json 2>&1`;
      const { stdout } = await execAsync(cmd, { timeout: 1200000 }); // 20 min timeout

      // Read outputs
      const fs = await import("fs/promises");
      const outputsRaw = await fs.readFile(`${process.cwd()}/deploy-outputs.json`, "utf-8");
      const outputs = JSON.parse(outputsRaw);

      return NextResponse.json({ status: "deployed", outputs });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Deploy failed";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  if (action === "destroy") {
    const stacks = targets
      .filter((t: string) => t in STACK_MAP)
      .map((t: string) => STACK_MAP[t])
      .join(" ");

    try {
      const cmd = `cd ${process.cwd()}/infra && npx cdk destroy ${stacks} --force 2>&1`;
      await execAsync(cmd, { timeout: 600000 }); // 10 min timeout
      return NextResponse.json({ status: "destroyed" });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Destroy failed";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
