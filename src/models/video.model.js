import mongoose,{Schema} from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const videoSchema = new Schema ({
  videoFile:{
    type:String,//Cloudinary url
    require:true
  },
  thumbnail:{
     type:String,//Cloudinary url
    require:true
  },
  title:{
     type:String,//Cloudinary url
    require:true
  },
  description:{
     type:String,//Cloudinary url
    require:true
  },
  duration:{
     type:Number,//Cloudinary url
    require:true
  },
  views:{
       type:Number,
       default:0
  },
  ispublished:{
    type: Boolean,
    default: true,
  },
  owner:{
    type: Schema.Types.ObjectId,
    ref: "User"
  }
},{timestamps:true})

videoSchema.plugin(mongooseAggregatePaginate)
export const video = mongoose.model("video",videoSchema);