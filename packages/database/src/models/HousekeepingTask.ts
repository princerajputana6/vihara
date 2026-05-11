import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

const HousekeepingTaskSchema = new Schema(
  {
    taskNumber: { type: String, unique: true, index: true },
    hotel: { type: Schema.Types.ObjectId, ref: "Hotel", required: true },
    room: { type: Schema.Types.ObjectId, ref: "Room", index: true },
    assignedTo: { type: Schema.Types.ObjectId, index: true }, // Staff or Admin id
    taskType: {
      type: String,
      enum: ["cleaning", "maintenance", "inspection", "laundry", "restocking"],
      required: true,
    },
    priority: { type: String, enum: ["low", "medium", "high", "urgent"], default: "medium" },
    status: {
      type: String,
      enum: ["pending", "assigned", "in_progress", "completed", "cancelled"],
      default: "pending",
    },
    description: String,
    estimatedDuration: Number, // minutes
    actualDuration: Number,
    startTime: Date,
    completedTime: Date,
    dueDate: { type: Date, index: true },
    checklist: [
      {
        item: { type: String, required: true },
        completed: { type: Boolean, default: false },
      },
    ],
    metadata: { createdBy: Schema.Types.ObjectId },
    supplies: { type: [Schema.Types.Mixed], default: [] },
    images: { type: [String], default: [] },
  },
  { timestamps: true, collection: "housekeepingtasks" },
);

HousekeepingTaskSchema.index({ hotel: 1, status: 1 });
HousekeepingTaskSchema.index({ assignedTo: 1, status: 1 });

HousekeepingTaskSchema.pre("save", async function (next) {
  if (!this.taskNumber) {
    const count = await (this.constructor as Model<unknown>).countDocuments({});
    this.taskNumber = `HK${String(count + 1).padStart(6, "0")}`;
  }
  next();
});

export type HousekeepingTaskDoc = InferSchemaType<typeof HousekeepingTaskSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const HousekeepingTask: Model<HousekeepingTaskDoc> =
  (models.HousekeepingTask as Model<HousekeepingTaskDoc>) ||
  model<HousekeepingTaskDoc>("HousekeepingTask", HousekeepingTaskSchema);
